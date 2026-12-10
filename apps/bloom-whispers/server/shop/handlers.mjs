import { checkoutFilesVersion, filesFor, orderFilesVersion, requireFiles, requireProduct } from "./catalog.mjs";
import { fileResponse } from "./file-response.mjs";
import { config, guard, json, limitedText, orderToken, readJson, requireMethod, requireOrigin, sha256, ShopError, verifyStripe, verifyToken } from "./security.mjs";
import { confirmOrder, createOrder, getOrder, query, recordRefund } from "./store.mjs";
import { addSessionPrice, configuredPriceId, flushDeliveries, inlinePriceId, receiptUrl, stripe } from "./providers.mjs";

function requireEmail(env) {
  if (!env.RESEND_API_KEY?.startsWith("re_") || !env.BLOOM_SHOP_EMAIL_FROM || /[\r\n]/.test(env.BLOOM_SHOP_EMAIL_FROM))
    throw new ShopError(503, "Checkout is being prepared. Please try again later.");
}

function attributionFrom(body, request) {
  if (body.measurementConsent !== true) return { consent: false };
  const source = body.attribution && typeof body.attribution === "object" ? body.attribution : {};
  const result = { consent: true, consent_version: "shop-pilot-v1" };
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "epik", "ga_client_id", "ga_session_id"])
    if (typeof source[key] === "string" && source[key].length <= 256 && !/[\r\n<>]/.test(source[key])) result[key] = source[key];
  result.user_agent = (request.headers.get("user-agent") || "").slice(0, 512);
  return result;
}

async function limitCheckout(request, env) {
  const now = Math.floor(Date.now() / 1000);
  // Cloudflare supplies the client address. Persist only a secret-keyed, per-minute digest.
  const bucket = await sha256(`${env.BLOOM_SHOP_ACCESS_SECRET}:${Math.floor(now / 60)}:${request.headers.get("cf-connecting-ip") || "preview"}`);
  const result = await query(env, `INSERT INTO shop_checkout_limits (bucket,attempts,expires_at) VALUES (?1,1,?2)
    ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts`, bucket, now + 120).first();
  await query(env, "DELETE FROM shop_checkout_limits WHERE expires_at < ?1", now).run();
  if (result.attempts > 6) throw new ShopError(429, "Please wait a minute before trying checkout again.");
}

export function availability(request, env) {
  return guard(async () => {
    requireMethod(request, "GET"); config(env); requireEmail(env);
    const product = requireProduct(new URL(request.url).searchParams.get("productId") ?? "BW-030");
    configuredPriceId(env, product);
    const version = checkoutFilesVersion(env, product.id);
    await requireFiles(env, product.id, version);
    return json({ ok: true, mode: "test", sampleFiles: version === "sample", productId: product.id });
  });
}

export function checkout(request, env) {
  return guard(async () => {
    requireMethod(request, "POST"); const { origin } = config(env); requireOrigin(request, origin);
    const body = await readJson(request);
    const product = requireProduct(body.productId);
    await limitCheckout(request, env);
    // Prices, currency, quantities and redirect destinations are never accepted from the browser.
    const version = checkoutFilesVersion(env, product.id);
    requireEmail(env); await requireFiles(env, product.id, version);
    const form = new URLSearchParams({ mode: "payment", "line_items[0][quantity]": "1" });
    const fixedPriceId = await addSessionPrice(env, product, form);
    const now = Math.floor(Date.now() / 1000);
    const order = { id: crypto.randomUUID(), product_id: product.id, stripe_price_id: fixedPriceId ?? "",
      amount_subtotal: product.amount, currency: product.currency, sample_files: version === "sample" ? 1 : 0,
      files_version: version,
      attribution_json: JSON.stringify(attributionFrom(body, request)), created_at: now, access_expires_at: now + 30 * 86400 };
    await createOrder(env, order);
    form.set("client_reference_id", order.id);
    form.set("metadata[bloom_order_id]", order.id);
    form.set("metadata[bloom_product_id]", product.id);
    form.set("success_url", await receiptUrl(env, order));
    form.set("cancel_url", `${origin}/shop/${product.slug}/?checkout=cancelled`);
    form.set("billing_address_collection", "required");
    form.set("expires_at", String(now + 1800));
    form.set("custom_text[submit][message]", order.sample_files
      ? "Test checkout only. Your download contains a sample file, not the artwork collection."
      : "Test checkout only. No money will be charged.");
    if (env.BLOOM_SHOP_AUTOMATIC_TAX === "true") form.set("automatic_tax[enabled]", "true");
    let session;
    try {
      session = await stripe(env, "checkout/sessions", form, `bloom-checkout-${order.id}`);
      if (session.livemode !== false || !/^cs_test_[A-Za-z0-9]+$/.test(session.id || "")) throw new Error("Invalid test session");
      const url = new URL(session.url);
      if (url.origin !== "https://checkout.stripe.com") throw new Error("Invalid checkout destination");
      const priceId = fixedPriceId ?? await inlinePriceId(env, session, product);
      await query(env, "UPDATE shop_orders SET stripe_session_id=?1, stripe_price_id=?2 WHERE id=?3 AND status='pending'",
        session.id, priceId, order.id).run();
      return json({ ok: true, url: url.toString(), mode: "test" });
    } catch {
      await query(env, "UPDATE shop_orders SET status='failed' WHERE id=?1 AND status='pending'", order.id).run();
      throw new ShopError(503, "We couldn't open checkout. Please try again.");
    }
  });
}

function validateSession(session, order) {
  const line = session.line_items?.data;
  return session.id === order.stripe_session_id && session.livemode === false && session.mode === "payment"
    && session.payment_status === "paid" && session.client_reference_id === order.id
    && session.metadata?.bloom_order_id === order.id && session.metadata?.bloom_product_id === order.product_id
    && session.currency === order.currency && session.amount_subtotal === order.amount_subtotal
    && Number.isSafeInteger(session.amount_total) && session.amount_total >= session.amount_subtotal
    && /^pi_[A-Za-z0-9]+$/.test(session.payment_intent || "")
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(session.customer_details?.email || "") && session.customer_details.email.length <= 254
    && Array.isArray(line) && line.length === 1 && session.line_items.has_more !== true
    && line[0].quantity === 1 && line[0].price?.id === order.stripe_price_id;
}

export function webhook(request, env) {
  return guard(async () => {
    requireMethod(request, "POST"); config(env);
    const raw = await limitedText(request, 1024 * 1024);
    await verifyStripe(raw, request.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET);
    let event;
    try { event = JSON.parse(raw); } catch { throw new ShopError(400, "Invalid payment notification."); }
    if (event.livemode !== false) throw new ShopError(400, "This endpoint accepts test events only.");
    if (event.type === "charge.refunded") {
      const charge = event.data?.object;
      if (/^pi_[A-Za-z0-9]+$/.test(charge?.payment_intent || "") && Number.isSafeInteger(charge.amount_refunded) && charge.amount_refunded > 0)
        await recordRefund(env, charge.payment_intent, charge.amount_refunded);
      return json({ received: true });
    }
    const object = event.data?.object;
    if (["checkout.session.expired", "checkout.session.async_payment_failed"].includes(event.type)) {
      if (typeof object?.id === "string") await query(env,
        "UPDATE shop_orders SET status=?1 WHERE stripe_session_id=?2 AND status='pending'", event.type.endsWith("expired") ? "expired" : "failed", object.id).run();
      return json({ received: true });
    }
    if (!["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) return json({ received: true });
    if (!/^cs_test_[A-Za-z0-9]+$/.test(object?.id || "")) throw new ShopError(400, "Invalid payment notification.");
    const session = await stripe(env, `checkout/sessions/${object.id}?expand[]=line_items`);
    if (session.payment_status !== "paid") return json({ received: true });
    const order = await query(env, "SELECT * FROM shop_orders WHERE stripe_session_id=?1", session.id).first();
    if (!order) return json({ received: true }); // Other products in the same Stripe account are outside this shop.
    if (!validateSession(session, order)) throw new ShopError(400, "Payment details did not match this order.");
    await confirmOrder(env, order, session);
    // A provider failure returns 503 so Stripe retries; completed deliveries are not repeated.
    await flushDeliveries(env, order.id);
    return json({ received: true });
  });
}

function cookieName(id) { return `bw_order_${id.replaceAll("-", "")}`; }
async function authorizedOrder(request, env, id) {
  let token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token && typeof id === "string" && /^[0-9a-f-]{36}$/.test(id)) {
    const prefix = `${cookieName(id)}=`;
    token = (request.headers.get("cookie") || "").split(";").map(part => part.trim()).find(part => part.startsWith(prefix))?.slice(prefix.length);
  }
  const claims = await verifyToken(token, env.BLOOM_SHOP_ACCESS_SECRET);
  if (id && claims.id !== id) throw new ShopError(401, "Please use the access link from your order email.");
  const order = await getOrder(env, claims.id);
  if (!order || order.access_expires_at !== claims.exp) throw new ShopError(404, "We couldn't find that order.");
  return order;
}

export function orderDetails(request, env) {
  return guard(async () => {
    requireMethod(request, "POST"); const { origin } = config(env); requireOrigin(request, origin);
    const body = await readJson(request);
    const order = await authorizedOrder(request, env, body.orderId);
    const token = await orderToken(order, env.BLOOM_SHOP_ACCESS_SECRET);
    const headers = { "set-cookie": `${cookieName(order.id)}=${token}; Path=/api/shop; HttpOnly; Secure; SameSite=Strict; Max-Age=1800` };
    const email = await query(env, "SELECT state FROM shop_deliveries WHERE order_id=?1 AND kind='email'", order.id).first();
    const version = orderFilesVersion(order);
    const files = order.status === "paid" ? filesFor(order.product_id, version).map(({ id, label, kind, ratio, frameSizes, bytes }) => ({
      id, label, kind, ratio, frameSizes, bytes, url: `/api/shop/download?order=${order.id}&file=${id}`,
    })) : [];
    return json({ ok: true, orderId: order.id, status: order.status, productId: order.product_id, title: requireProduct(order.product_id).title,
      sampleFiles: version === "sample", filesVersion: version, amount: order.amount_total, currency: order.currency,
      emailSent: email?.state === "sent", files }, 200, headers);
  });
}

export async function download(request, env) {
  const response = await guard(async () => {
    if (request.method !== "HEAD") requireMethod(request, "GET");
    config(env);
    const url = new URL(request.url);
    const order = await authorizedOrder(request, env, url.searchParams.get("order"));
    if (order.status !== "paid") throw new ShopError(403, "Downloads are available for paid orders only.");
    const file = filesFor(order.product_id, orderFilesVersion(order)).find(item => item.id === url.searchParams.get("file"));
    if (!file) throw new ShopError(404, "We couldn't find that file.");
    return fileResponse(request, env.BLOOM_SHOP_FILES, file);
  });
  // HEAD also suppresses the JSON body of an authorization or storage error.
  return request.method === "HEAD" && response.body ? new Response(null, response) : response;
}

export function retryDelivery(request, env) {
  return guard(async () => {
    requireMethod(request, "POST"); const { origin } = config(env); requireOrigin(request, origin);
    const body = await readJson(request);
    const order = await authorizedOrder(request, env, body.orderId);
    if (order.status !== "paid") throw new ShopError(403, "Delivery is available for paid orders only.");
    await flushDeliveries(env, order.id);
    return json({ ok: true, message: "Your download email has been sent. Please check your inbox." });
  });
}
