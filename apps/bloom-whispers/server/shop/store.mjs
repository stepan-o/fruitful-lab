import { reviewedRegion, regionalBasis } from "../../lib/shop/pinterest-region.mjs";
import { permitsDelivery } from "../../lib/shop/cookie-policy.mjs";
export function query(env, sql, ...values) { return env.BLOOM_SHOP_DB.prepare(sql).bind(...values); }
export function getOrder(env, id) { return query(env, "SELECT * FROM shop_orders WHERE id = ?1", id).first(); }

export async function createOrder(env, order) {
  await query(env, `INSERT INTO shop_orders
    (id,product_id,stripe_price_id,amount_subtotal,amount_total,currency,sample_files,attribution_json,created_at,access_expires_at,files_version)
    VALUES (?1,?2,?3,?4,?4,?5,?6,?7,?8,?9,?10)`,
    order.id, order.product_id, order.stripe_price_id, order.amount_subtotal, order.currency,
    order.sample_files, order.attribution_json, order.created_at, order.access_expires_at, order.files_version).run();
}

export async function confirmOrder(env, order, session) {
  const now = Math.floor(Date.now() / 1000);
  const address=session.customer_details?.address;
  const withhold=JSON.parse(order.attribution_json).basis===regionalBasis && !reviewedRegion(address?.country,address?.state);
  await query(env, `UPDATE shop_orders SET
    attribution_json=CASE WHEN ?7=1 THEN json_set(json_remove(attribution_json,'$.epik','$.withdrawal_hash'),'$.pinterest',json('false')) ELSE attribution_json END,
    payment_intent_id = ?1, customer_email = ?2, amount_total = ?3,
    paid_at = COALESCE(paid_at, ?4),
    status = CASE WHEN status = 'refunded' OR COALESCE((SELECT amount_refunded FROM shop_refunds WHERE payment_intent_id = ?1), 0) >= ?3
      THEN 'refunded' ELSE 'paid' END
    WHERE id = ?5 AND stripe_session_id = ?6`,
    session.payment_intent, session.customer_details.email, session.amount_total, now, order.id, session.id,withhold?1:0).run();
  const updated = await getOrder(env, order.id);
  if (updated.status !== "paid") return updated;
  const attribution = JSON.parse(updated.attribution_json);
  const kinds = ["email"];
  if (permitsDelivery(attribution, "ga4", !session.livemode) && env.BLOOM_SHOP_GA_MEASUREMENT_ID && env.BLOOM_SHOP_GA_API_SECRET) kinds.push("ga4");
  if (permitsDelivery(attribution, "pinterest", !session.livemode) && env.BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID && env.BLOOM_SHOP_PINTEREST_TOKEN) kinds.push("pinterest");
  await env.BLOOM_SHOP_DB.batch(kinds.map(kind => query(env,
    `INSERT OR IGNORE INTO shop_deliveries (order_id,kind)
     SELECT id,?1 FROM shop_orders WHERE id = ?2 AND status = 'paid'`, kind, order.id)));
  return updated;
}

export async function recordRefund(env, paymentIntent, amount) {
  const now = Math.floor(Date.now() / 1000);
  await env.BLOOM_SHOP_DB.batch([
    query(env, `INSERT INTO shop_refunds (payment_intent_id,amount_refunded,updated_at) VALUES (?1,?2,?3)
      ON CONFLICT(payment_intent_id) DO UPDATE SET amount_refunded = MAX(amount_refunded,excluded.amount_refunded),updated_at=excluded.updated_at`, paymentIntent, amount, now),
    query(env, `UPDATE shop_orders SET status='refunded' WHERE payment_intent_id=?1
      AND amount_total <= (SELECT amount_refunded FROM shop_refunds WHERE payment_intent_id=?1)`, paymentIntent),
    query(env, `UPDATE shop_deliveries SET state='cancelled' WHERE state != 'sent'
      AND order_id IN (SELECT id FROM shop_orders WHERE payment_intent_id=?1 AND status='refunded')`, paymentIntent),
  ]);
}

export function claimDelivery(env, orderId, kind) {
  const now = Math.floor(Date.now() / 1000);
  return query(env, `UPDATE shop_deliveries SET state='sending',lease_until=?1,attempts=attempts+1
    WHERE order_id=?2 AND kind=?3 AND (state='pending' OR (state='sending' AND lease_until < ?4))
    AND EXISTS (SELECT 1 FROM shop_orders WHERE id=?2 AND status='paid') RETURNING *`, now + 90, orderId, kind, now).first();
}
