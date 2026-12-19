import { regionalBasis } from "../../lib/shop/pinterest-region.mjs";
import { permitsDelivery } from "../../lib/shop/cookie-policy.mjs";
import { approvedBatchPrices } from "./approved-batch-prices.mjs";
import { orderFilesVersion, requireProduct } from "./catalog.mjs";
import { ShopError, orderMode, orderToken, sha256 } from "./security.mjs";
import { claimDelivery, getOrder, query } from "./store.mjs";

export async function providerFetch(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Provider request failed");
  return response;
}

export async function stripe(env, path, form, idempotencyKey) {
  const headers = { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Stripe-Version": "2025-02-24.acacia" };
  if (path === "checkout/sessions" && form?.has("branding_settings[display_name]")) {
    headers["Stripe-Version"] = "2025-09-30.clover";
  }
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  if (form) headers["content-type"] = "application/x-www-form-urlencoded";
  const response = await providerFetch(`https://api.stripe.com/v1/${path}`, { method: form ? "POST" : "GET", headers, body: form });
  return response.json();
}

// Production uses fixed Stripe prices. Paid orders keep their original price IDs.
const livePrices = {
  ...approvedBatchPrices,
  "BW-030": "price_1UoCkcLhC745dbuPwRWF8ly9",
  "BW-013": "price_1UkZitLhC745dbuPB1MXrhqc",
  "BW-4570908587": "price_1UkViQLhC745dbuPOGLbGpFY",
  "BW-4570899691": "price_1UkVibLhC745dbuPbpYGJYkj",
  "BW-014": "price_1UkVigLhC745dbuPdR7Pzkvc"
};

export function configuredPriceId(env, product, mode) {
  if (product.id !== "BW-030" && mode !== "live") return null;
  // The original BW030 binding holds the pilot CAD price or the previous live USD price.
  const key = mode === "live" && product.id === "BW-030"
    ? "BLOOM_SHOP_STRIPE_PRICE_BW030_USD"
    : "BLOOM_SHOP_STRIPE_PRICE_" + product.id.replace("-", "");
  const id = env[key] ?? (mode === "live" ? livePrices[product.id] : undefined);
  if (!/^price_[A-Za-z0-9]+$/.test(id || "")) throw new ShopError(503, "This product is being prepared. Please check back soon.");
  return id;
}

export async function addSessionPrice(env, product, form, mode) {
  const id = configuredPriceId(env, product, mode);
  if (id) {
    const price = await stripe(env, `prices/${id}`);
    if (price.id !== id || price.livemode !== (mode === "live") || price.active !== true || price.type !== "one_time"
      || price.currency !== product.currency || price.unit_amount !== product.amount || price.recurring)
      throw new ShopError(503, "This product is being prepared. Please check back soon.");
    if (mode === "live") {
      if (price.tax_behavior !== "inclusive" || price.metadata?.bloom_product_id !== product.id)
        throw new ShopError(503, "This product is being prepared. Please check back soon.");
      // Keep the advertised currency and total even if the account enables local pricing.
      form.set("currency", product.currency);
      form.set("adaptive_pricing[enabled]", "false");
    }
    form.set("line_items[0][price]", id);
  } else {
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

async function purchaseTax(env, order, live, session) {
  if (!live) return session?.total_details?.amount_tax ?? order.amount_total - order.amount_subtotal;
  // On a manual delivery retry, recover the same Stripe tax amount used on the webhook.
  const paid = session ?? await stripe(env, `checkout/sessions/${order.stripe_session_id}`);
  const tax = paid.total_details?.amount_tax;
  if (paid.id !== order.stripe_session_id || paid.livemode !== true || paid.payment_status !== "paid"
    || paid.currency !== order.currency || paid.amount_total !== order.amount_total
    || !Number.isSafeInteger(tax) || tax < 0 || tax > paid.amount_total)
    throw new Error("Stripe purchase totals are unavailable");
  return tax;
}

async function sendDelivery(env, order, kind, mode, session) {
  const live = mode === "live";
  const product = requireProduct(order.product_id);
  const cart=order.cart_json ? JSON.parse(order.cart_json) : null;
  const orderTitle=cart ? cart.map(p=>p.title).join(", ") : product.title;
  if (kind === "email") {
    const url = await receiptUrl(env, order);
    const message = live ? "Thank you for your purchase. Your files are ready to download." : "Thank you for visiting Bloom Whispers.\n\nThis was a test checkout; no money was charged.";
    await providerFetch("https://api.resend.com/emails", {
      method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json", "Idempotency-Key": `bloom-shop-${order.id}` },
      body: JSON.stringify({ from: env.BLOOM_SHOP_EMAIL_FROM, to: [order.customer_email],
        subject: `Your Bloom Whispers ${live ? "download" : "test download"} — ${cart && cart.length>1 ? cart.length+" downloads" : orderTitle}`,
        text: `${message}\n\n${orderTitle}${orderFilesVersion(order) === "sample" ? " (sample delivery)" : ""}:\n${url}\n\nYour access link is valid for 30 days. Keep this email to return to your downloads. If you need help, reply to this email.\n\nBloom Whispers`,
        reply_to: env.BLOOM_SHOP_SUPPORT_EMAIL || "hello@bloomwhispers.com" }),
    });
    return;
  }
  const attribution = JSON.parse(order.attribution_json);
  if (!permitsDelivery(attribution,kind,!live)) return;
  if (kind === "ga4") {
    const url = new URL(live ? "/mp/collect" : "/debug/mp/collect", "https://www.google-analytics.com");
    const tax = await purchaseTax(env, order, live, session);
    const value = (order.amount_total - tax) / 100;
    let items=[{item_id:product.id,item_name:product.title,price:value,quantity:1}];
    if(cart) {
      const lines=session?.line_items ?? await stripe(env,`checkout/sessions/${order.stripe_session_id}/line_items?limit=100&expand[]=data.price.product`);
      items=cart.map(p=>{
        const line=lines.data?.find(l=>p.priceId ? l.price?.id===p.priceId : l.price?.product?.metadata?.bloom_product_id===p.id);
        if(!line || !Number.isSafeInteger(line.amount_tax) || line.amount_tax<0 || line.amount_tax>p.amount) throw new Error("Missing line tax");
        return {item_id:p.id,item_name:p.title,price:(p.amount-line.amount_tax)/100,quantity:1};
      });
    }
    url.searchParams.set("measurement_id", env.BLOOM_SHOP_GA_MEASUREMENT_ID);
    url.searchParams.set("api_secret", env.BLOOM_SHOP_GA_API_SECRET);
    const response = await providerFetch(url.toString(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      consent: { ad_user_data:"DENIED", ad_personalization:"DENIED" },
      client_id: purchaseClientId(attribution.ga_client_id, order.id),
      ...(live ? { timestamp_micros: order.paid_at * 1_000_000 } : { validation_behavior: "ENFORCE_RECOMMENDATIONS" }),
      events: [{ name: "purchase", params: { transaction_id: order.id, currency: order.currency.toUpperCase(), value,
        tax: tax / 100, engagement_time_msec: 1,
        ...(attribution.ga_session_id ? { session_id: Number(attribution.ga_session_id) } : {}),
        ...Object.fromEntries(Object.entries({ source: attribution.utm_source, medium: attribution.utm_medium,
          campaign: attribution.utm_campaign, campaign_id: attribution.utm_id, content: attribution.utm_content,
          term: attribution.utm_term }).filter(([, v]) => v).map(([k, v]) => [k, v.slice(0, 100)])),
        items } }],
    }) });
    if (live) return; // Google collection succeeds with an empty HTTP response.
    const result = await response.json();
    if (!Array.isArray(result.validationMessages) || result.validationMessages.length) throw new Error("Analytics validation failed");
    return;
  }
  if (kind === "pinterest") {
    if (!/^\d+$/.test(env.BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID || "")) throw new Error("Invalid advertiser configuration");
    const regional=attribution.basis===regionalBasis;
    const response = await providerFetch(`https://api.pinterest.com/v5/ad_accounts/${env.BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID}/events${live ? "" : "?test=true"}`, {
      method: "POST", headers: { authorization: `Bearer ${env.BLOOM_SHOP_PINTEREST_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ data: [{ event_name: "checkout", action_source: "web", event_id: order.id,
        event_time: order.paid_at, event_source_url: new URL(regional?"/shop/":`/shop/${product.slug}/`,env.BLOOM_SHOP_ORIGIN).href,
        user_data: { em: [await sha256(order.customer_email.trim().toLowerCase())],
          ...(attribution.epik ? { click_id: attribution.epik } : {}),
          ...(attribution.user_agent ? { client_user_agent: attribution.user_agent } : {}) },
        custom_data: { currency: order.currency.toUpperCase(), value: (order.amount_total / 100).toFixed(2), order_id: order.id,
          ...(regional?{}:{content_ids: cart ? cart.map(p=>p.id) : [product.id], num_items: cart ? cart.length : 1}) }, opt_out: false }] }),
    });
    const result = await response.json();
    if (result.num_events_received !== 1 || result.num_events_processed !== 1) throw new Error("Conversion validation failed");
  }
}

export async function flushDeliveries(env, orderId, mode, session) {
  const order = await getOrder(env, orderId);
  if (!order || order.status !== "paid") return;
  if (orderMode(order) !== mode) throw new ShopError(404, "We couldn't find that order.");
  const pending = await query(env, "SELECT * FROM shop_deliveries WHERE order_id=?1 AND state IN ('pending','sending')", orderId).all();
  let failed = false;
  for (const delivery of pending.results) {
    const claimed = await claimDelivery(env, orderId, delivery.kind);
    if (!claimed) { failed = true; continue; }
    try {
      // Recheck revocation immediately before contacting a provider.
      const current=await getOrder(env,orderId);
      if (current.status !== "paid") continue;
      if (delivery.kind==="pinterest" && !permitsDelivery(JSON.parse(current.attribution_json),"pinterest",mode!=="live")) {
        await query(env,"DELETE FROM shop_deliveries WHERE order_id=?1 AND kind='pinterest' AND state='sending'",orderId).run();
        continue;
      }
      await sendDelivery(env, current, delivery.kind, mode, session);
      await query(env, "UPDATE shop_deliveries SET state='sent',sent_at=?1,lease_until=0 WHERE order_id=?2 AND kind=?3 AND state='sending'", Math.floor(Date.now() / 1000), orderId, delivery.kind).run();
    } catch {
      failed = true;
      await query(env, "UPDATE shop_deliveries SET state='pending',lease_until=0 WHERE order_id=?1 AND kind=?2 AND state='sending'", orderId, delivery.kind).run();
    }
  }
  if (failed) throw new ShopError(503, "Your order is saved. Delivery is retrying; please check your email shortly.");
}
