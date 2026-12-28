import { orderFilesVersion, requireProduct } from "./catalog.mjs";
import { ShopError, orderToken, sha256 } from "./security.mjs";
import { claimDelivery, getOrder, query } from "./store.mjs";

export async function providerFetch(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Provider request failed");
  return response;
}

export async function stripe(env, path, form, idempotencyKey) {
  const headers = { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Stripe-Version": "2025-02-24.acacia" };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  if (form) headers["content-type"] = "application/x-www-form-urlencoded";
  const response = await providerFetch(`https://api.stripe.com/v1/${path}`, { method: form ? "POST" : "GET", headers, body: form });
  return response.json();
}

// Existing bundle orders use a fixed sandbox price. Other catalog entries can supply
// a one-time price directly from server-owned catalog data when their session is created.
export function configuredPriceId(env, product) {
  if (product.id !== "BW-030") return null;
  const id = env.BLOOM_SHOP_STRIPE_PRICE_BW030;
  if (!/^price_[A-Za-z0-9]+$/.test(id || "")) throw new ShopError(503, "This product is being prepared. Please check back soon.");
  return id;
}

export async function addSessionPrice(env, product, form) {
  const id = configuredPriceId(env, product);
  if (id) {
    const price = await stripe(env, `prices/${id}`);
    if (price.id !== id || price.livemode !== false || price.active !== true || price.type !== "one_time"
      || price.currency !== product.currency || price.unit_amount !== product.amount || price.recurring)
      throw new ShopError(503, "This product is being prepared. Please check back soon.");
    form.set("line_items[0][price]", id);
  } else {
    if (product.taxBehavior === "inclusive") {
      form.set("line_items[0][price_data][tax_behavior]", "inclusive");
      form.set("line_items[0][price_data][product_data][tax_code]", "txcd_10000000");
      form.set("adaptive_pricing[enabled]", "false");
      form.set("currency", product.currency);
    }
    form.set("line_items[0][price_data][currency]", product.currency);
    form.set("line_items[0][price_data][unit_amount]", String(product.amount));
    form.set("line_items[0][price_data][product_data][name]", product.title);
    form.set("line_items[0][price_data][product_data][metadata][bloom_product_id]", product.id);
    form.set("expand[]", "line_items.data.price.product");
  }
  return id;
}

export async function inlinePriceId(env, session, product) {
  let items = session.line_items;
  if (!items?.data?.[0]?.price?.product || typeof items.data[0].price.product === "string") {
    // A Stripe response can omit expanded fields. Retrieve the line from this same
    // session before returning its URL. Never create a second session as a fallback.
    items = await stripe(env, `checkout/sessions/${session.id}/line_items?limit=1&expand[]=data.price.product`);
  }
  const line = items.data?.[0];
  const price = line?.price;
  if (items.has_more !== false || items.data?.length !== 1 || line?.quantity !== 1
    || !/^price_[A-Za-z0-9]+$/.test(price?.id || "") || price.livemode !== false || price.type !== "one_time"
    || price.currency !== product.currency || price.unit_amount !== product.amount
    || price.product?.metadata?.bloom_product_id !== product.id)
    throw new Error("Stripe returned an unexpected catalog item");
  return price.id;
}

export async function receiptUrl(env, order) {
  const fragment = new URLSearchParams({ access: await orderToken(order, env.BLOOM_SHOP_ACCESS_SECRET) });
  return `${new URL(env.BLOOM_SHOP_ORIGIN).origin}/shop/order/#${fragment}`;
}

function purchaseClientId(browserClientId, orderId) {
  if (/^[1-9]\d*\.[1-9]\d*$/.test(browserClientId)) return browserClientId;
  // With no browser ID, use two stable decimal numbers scoped to this order.
  const hex = orderId.replaceAll("-", "");
  const first = BigInt("0x" + hex.slice(0, 16));
  const second = BigInt("0x" + hex.slice(16));
  return `${first}.${second}`;
}

async function sendDelivery(env, order, kind) {
  const product = requireProduct(order.product_id);
  if (kind === "email") {
    const url = await receiptUrl(env, order);
    await providerFetch("https://api.resend.com/emails", {
      method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json", "Idempotency-Key": `bloom-shop-${order.id}` },
      body: JSON.stringify({ from: env.BLOOM_SHOP_EMAIL_FROM, to: [order.customer_email],
        subject: `Your Bloom Whispers test download — ${product.title}`,
        text: `Thank you for visiting Bloom Whispers.\n\nThis was a test checkout; no money was charged.\n\n${product.title}${orderFilesVersion(order) === "sample" ? " (sample delivery)" : ""}:\n${url}\n\nYour access link is valid for 30 days. Keep this email to return to your downloads. If you need help, reply to this email.\n\nBloom Whispers`,
        reply_to: env.BLOOM_SHOP_SUPPORT_EMAIL || "hello@bloomwhispers.com" }),
    });
    return;
  }
  const attribution = JSON.parse(order.attribution_json);
  if (attribution.consent !== true) return;
  if (kind === "ga4") {
    // Validation endpoint only: test payments must never become production revenue.
    const url = new URL("https://www.google-analytics.com/debug/mp/collect");
    url.searchParams.set("measurement_id", env.BLOOM_SHOP_GA_MEASUREMENT_ID);
    url.searchParams.set("api_secret", env.BLOOM_SHOP_GA_API_SECRET);
    const response = await providerFetch(url.toString(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      client_id: purchaseClientId(attribution.ga_client_id, order.id),
      validation_behavior: "ENFORCE_RECOMMENDATIONS",
      events: [{ name: "purchase", params: { transaction_id: order.id, currency: order.currency.toUpperCase(), value: order.amount_subtotal / 100,
        tax: (order.amount_total - order.amount_subtotal) / 100, engagement_time_msec: 1,
        ...(attribution.ga_session_id ? { session_id: attribution.ga_session_id } : {}),
        items: [{ item_id: product.id, item_name: product.title, price: order.amount_subtotal / 100, quantity: 1 }] } }],
    }) });
    const result = await response.json();
    if (!Array.isArray(result.validationMessages) || result.validationMessages.length) throw new Error("Analytics validation failed");
    return;
  }
  if (kind === "pinterest") {
    if (!/^\d+$/.test(env.BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID || "")) throw new Error("Invalid advertiser configuration");
    const response = await providerFetch(`https://api.pinterest.com/v5/ad_accounts/${env.BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID}/events?test=true`, {
      method: "POST", headers: { authorization: `Bearer ${env.BLOOM_SHOP_PINTEREST_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ data: [{ event_name: "checkout", action_source: "web", event_id: order.id,
        event_time: order.paid_at, event_source_url: `${new URL(env.BLOOM_SHOP_ORIGIN).origin}/shop/${product.slug}/`,
        user_data: { em: [await sha256(order.customer_email.trim().toLowerCase())],
          ...(attribution.epik ? { click_id: attribution.epik } : {}),
          ...(attribution.user_agent ? { client_user_agent: attribution.user_agent } : {}) },
        custom_data: { currency: order.currency.toUpperCase(), value: String(order.amount_subtotal / 100), order_id: order.id,
          content_ids: [product.id], num_items: 1 }, opt_out: false }] }),
    });
    const result = await response.json();
    if (result.num_events_received !== 1 || result.num_events_processed !== 1) throw new Error("Conversion validation failed");
  }
}

export async function flushDeliveries(env, orderId) {
  const order = await getOrder(env, orderId);
  if (!order || order.status !== "paid") return;
  const pending = await query(env, "SELECT * FROM shop_deliveries WHERE order_id=?1 AND state IN ('pending','sending')", orderId).all();
  let failed = false;
  for (const delivery of pending.results) {
    const claimed = await claimDelivery(env, orderId, delivery.kind);
    if (!claimed) { failed = true; continue; }
    try {
      // Recheck revocation immediately before contacting a provider.
      if ((await getOrder(env, orderId)).status !== "paid") continue;
      await sendDelivery(env, order, delivery.kind);
      await query(env, "UPDATE shop_deliveries SET state='sent',sent_at=?1,lease_until=0 WHERE order_id=?2 AND kind=?3 AND state='sending'", Math.floor(Date.now() / 1000), orderId, delivery.kind).run();
    } catch {
      failed = true;
      await query(env, "UPDATE shop_deliveries SET state='pending',lease_until=0 WHERE order_id=?1 AND kind=?2 AND state='sending'", orderId, delivery.kind).run();
    }
  }
  if (failed) throw new ShopError(503, "Your order is saved. Delivery is retrying; please check your email shortly.");
}
