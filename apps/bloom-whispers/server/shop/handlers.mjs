import { defaultAttribution, withdrawalHandle } from "./regional-pinterest.mjs";
import { cookieValue, refusalCookie } from "../../lib/shop/pinterest-region.mjs";
import { choiceName, choiceVersion, cookieChoice, permittedField } from "../../lib/shop/cookie-policy.mjs";
import { readCart, cartLines, addCartPrices, matchCartLines } from "./cart.mjs";
import { campaignKeys, campaignQuery } from "../../lib/shop/campaign.mjs";
import { checkoutFilesVersion, filesFor, orderFilesVersion, requireFiles, requireProduct } from "./catalog.mjs";
import { fileResponse } from "./file-response.mjs";
import { config, guard, json, limitedText, orderMode, orderToken, readJson, requireMethod, requireOrigin, sessionMode, sha256, ShopError, verifyStripe, verifyToken } from "./security.mjs";
import { confirmOrder, createOrder, getOrder, query, recordRefund } from "./store.mjs";
import { addSessionPrice, configuredPriceId, flushDeliveries, inlinePriceId, receiptUrl, stripe } from "./providers.mjs";

function requireEmail(env) {
  if (!env.RESEND_API_KEY?.startsWith("re_") || !env.BLOOM_SHOP_EMAIL_FROM || /[\r\n]/.test(env.BLOOM_SHOP_EMAIL_FROM))
    throw new ShopError(503, "Checkout is being prepared. Please try again later.");
}

function requireCheckoutSettings(env, mode) {
  requireEmail(env);
  if (mode === "live" && !["true", "false"].includes(env.BLOOM_SHOP_AUTOMATIC_TAX))
    throw new ShopError(503, "Checkout is being prepared. Please check back soon.");
}

function attributionFrom(body, request, mode) {
  const cookie = request.headers.get("cookie") || "", gpc = request.headers.get("sec-gpc") === "1" || body.pinterestDisabled===true || cookieValue(cookie,refusalCookie)==="1";
  const choice = cookieChoice(cookie, gpc);
  const scoped = body.measurementVersion === choiceVersion || cookie.split(";").some(c=>c.trim().startsWith(choiceName+"="));
  if (body.measurementVersion===choiceVersion && !choice && !gpc) {
    const regional=defaultAttribution(body,request); if(regional) return regional;
  }
  if ((scoped && !choice) || (!scoped && body.measurementConsent !== true)) return { consent:false };
  const source = body.attribution && typeof body.attribution === "object" ? body.attribution : {};
  // Cached versions of the live shop only mentioned Google. Never broaden an earlier choice.
  const both = body.measurementVersion === "shop-google-pinterest-v2";
  const analytics = scoped ? choice.analytics : true;
  const pinterest = scoped ? choice.pinterest : !gpc && (both || mode === "test");
  const result = scoped ? { consent: analytics || pinterest, consent_version: choiceVersion, analytics, pinterest, saved_at: choice.savedAt }
    : { consent: true, ...(gpc ? {pinterest:false} : {}), consent_version: both ? "shop-google-pinterest-v2" : mode === "test" ? "shop-pilot-v1" : "shop-google-v1" };
  const fields = [...campaignKeys, "ga_client_id", "ga_session_id"].filter(k=>permittedField(k,analytics,pinterest));
  if (pinterest) {
    result.user_agent = (request.headers.get("user-agent") || "").slice(0, 512);
  }
  for (const key of fields)
    if (typeof source[key] === "string" && source[key].length <= 256 && !/[\r\n<>]/.test(source[key])) result[key] = source[key];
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
    requireMethod(request, "GET"); const { mode } = config(env, request); requireCheckoutSettings(env, mode);
    const product = requireProduct(new URL(request.url).searchParams.get("productId") ?? "BW-030", mode, env.BLOOM_SHOP_RELEASE_PRODUCTS);
    configuredPriceId(env, product, mode);
    const version = checkoutFilesVersion(env, product.id, mode);
    await requireFiles(env, product.id, version);
    return json({ ok: true, mode, sampleFiles: version === "sample", productId: product.id });
  });
}

export function checkout(request, env) {
  return guard(async () => {
    requireMethod(request, "POST"); const { origin, mode } = config(env, request); requireOrigin(request, origin);
    const body = await readJson(request);
    const cart = Object.hasOwn(body,"productIds");
    await limitCheckout(request, env);
    requireCheckoutSettings(env, mode);
    const lines = cart ? await cartLines(env,body.productIds,mode) : null;
    const product = lines ? requireProduct(lines[0].id,"live",env.BLOOM_SHOP_RELEASE_PRODUCTS) : requireProduct(body.productId,mode,env.BLOOM_SHOP_RELEASE_PRODUCTS);
    const version = lines ? lines[0].version : checkoutFilesVersion(env,product.id,mode);
    if(!lines) await requireFiles(env,product.id,version);
    // Both Bloom Whispers checkout paths set the appearance on this session only.
    const form = new URLSearchParams({
      mode: "payment",
      "line_items[0][quantity]": "1",
      "branding_settings[display_name]": "Bloom Whispers",
      "branding_settings[logo][type]": "url",
      "branding_settings[logo][url]": "https://bloomwhispers.com/assets/bloom%20whispers%20assets%20logo.png",
      "branding_settings[button_color]": "#203f35",
      "branding_settings[background_color]": "#fffdf7",
      "branding_settings[border_style]": "rounded",
    });
    if(lines) addCartPrices(form,lines);
    const fixedPriceId = lines ? null : await addSessionPrice(env,product,form,mode);
    const now = Math.floor(Date.now() / 1000);
    const attribution=attributionFrom(body,request,mode);
    const withdrawal=await withdrawalHandle(request,attribution);
    const order = { id: crypto.randomUUID(), product_id: product.id, stripe_price_id: fixedPriceId ?? "",
      amount_subtotal: lines ? lines.reduce((n,p)=>n+p.amount,0) : product.amount, currency: product.currency, sample_files: version === "sample" ? 1 : 0,
      files_version: version,
      attribution_json: JSON.stringify(attribution), created_at: now, access_expires_at: now + 30 * 86400 };
    await createOrder(env, order);
    if(lines) await query(env,"UPDATE shop_orders SET cart_json=?1 WHERE id=?2",JSON.stringify(lines),order.id).run();
    form.set("client_reference_id", order.id);
    form.set("metadata[bloom_order_id]", order.id);
    form.set("metadata[bloom_product_id]", product.id);
    // Stripe copies PaymentIntent metadata to the Charge used for refund notifications.
    form.set("payment_intent_data[metadata][bloom_order_id]", order.id);
    form.set("payment_intent_data[metadata][bloom_product_id]", product.id);
    form.set("success_url", await receiptUrl(env, order));
    const cancel = new URL(`/shop/${product.slug}/`, origin);
    cancel.search = campaignQuery(new URLSearchParams(JSON.parse(order.attribution_json)));
    cancel.searchParams.set("checkout", "cancelled");
    if(lines) cancel.searchParams.set("cart","open");
    form.set("cancel_url", cancel.toString());
    form.set("billing_address_collection", "required");
    form.set("expires_at", String(now + 1800));
    if (mode === "test") form.set("custom_text[submit][message]", order.sample_files
      ? "Test checkout only. Your download contains a sample file, not the artwork collection."
      : "Test checkout only. No money will be charged.");
    if (env.BLOOM_SHOP_AUTOMATIC_TAX === "true") form.set("automatic_tax[enabled]", "true");
    let session;
    try {
      session = await stripe(env, "checkout/sessions", form, `bloom-checkout-${order.id}`);
      if (session.livemode !== (mode === "live") || sessionMode(session.id) !== mode) throw new Error("Invalid payment session");
      const url = new URL(session.url);
      if (url.origin !== "https://checkout.stripe.com") throw new Error("Invalid checkout destination");
      const priceId = lines ? (lines[0].priceId || "") : fixedPriceId ?? await inlinePriceId(env, session, product);
      await query(env, "UPDATE shop_orders SET stripe_session_id=?1, stripe_price_id=?2 WHERE id=?3 AND status='pending'",
        session.id, priceId, order.id).run();
      return json({ ok: true, url: url.toString(), mode, ...(lines ? {orderId:order.id} : {}) },200,withdrawal?{"set-cookie":withdrawal}:{});
    } catch {
      await query(env, "UPDATE shop_orders SET status='failed' WHERE id=?1 AND status='pending'", order.id).run();
      throw new ShopError(503, "We couldn't open checkout. Please try again.");
    }
  });
}

function validateSession(session, order, mode) {
  const line = session.line_items?.data;
  const cart=readCart(order);
  return session.id === order.stripe_session_id && session.livemode === (mode === "live") && session.mode === "payment"
    && session.payment_status === "paid" && session.client_reference_id === order.id
    && session.metadata?.bloom_order_id === order.id && session.metadata?.bloom_product_id === order.product_id
    && session.currency === order.currency && session.amount_subtotal === order.amount_subtotal
    && Number.isSafeInteger(session.amount_total) && session.amount_total >= session.amount_subtotal
    && /^pi_[A-Za-z0-9]+$/.test(session.payment_intent || "")
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(session.customer_details?.email || "") && session.customer_details.email.length <= 254
    && (cart ? session.amount_total===order.amount_subtotal && matchCartLines(cart,session.line_items,mode) : (Array.isArray(line) && line.length === 1 && session.line_items.has_more !== true
    && line[0].quantity === 1 && line[0].price?.id === order.stripe_price_id));
}

async function taggedOrder(env, metadata) {
  if (typeof metadata?.bloom_order_id !== "string" || typeof metadata.bloom_product_id !== "string") return null;
  const order = await getOrder(env, metadata.bloom_order_id);
  if (!order || order.product_id !== metadata.bloom_product_id) return null;
  if (!order.stripe_session_id && order.status === "pending")
    throw new ShopError(503, "The checkout session is still being saved. Please retry.");
  return order;
}

async function handleRefund(env, charge, mode) {
  const intent = charge?.payment_intent;
  if (typeof intent !== "string" || !/^pi_[A-Za-z0-9]+$/.test(intent) || !Number.isSafeInteger(charge.amount_refunded) || charge.amount_refunded <= 0) return;
  // This also handles completed orders created before Charge metadata was added.
  const known = await query(env, "SELECT * FROM shop_orders WHERE payment_intent_id=?1", intent).first();
  const order = known ?? await taggedOrder(env, charge.metadata);
  if (!order || orderMode(order) !== mode) return;
  if (order.payment_intent_id) {
    if (order.payment_intent_id !== intent) return;
  } else {
    // A refund can arrive before payment confirmation. Read only a known shop session.
    if (!order.stripe_session_id) return;
    const session = await stripe(env, `checkout/sessions/${order.stripe_session_id}`);
    if (session.id !== order.stripe_session_id || session.livemode !== (mode === "live")
      || session.client_reference_id !== order.id) return;
    if (!session.payment_intent) throw new ShopError(503, "The payment is still being confirmed. Please retry.");
    if (session.payment_intent !== intent) return;
  }
  await recordRefund(env, intent, charge.amount_refunded);
}

export function webhook(request, env) {
  return guard(async () => {
    requireMethod(request, "POST"); const { mode } = config(env, request);
    const raw = await limitedText(request, 1024 * 1024);
    await verifyStripe(raw, request.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET);
    let event;
    try { event = JSON.parse(raw); } catch { throw new ShopError(400, "Invalid payment notification."); }
    if (event.livemode !== (mode === "live")) throw new ShopError(400, "Payment notification mode does not match this shop.");
    if (event.type === "charge.refunded") {
      await handleRefund(env, event.data?.object, mode);
      return json({ received: true });
    }
    const object = event.data?.object;
    const failed = ["checkout.session.expired", "checkout.session.async_payment_failed"].includes(event.type);
    if (!failed && !["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) return json({ received: true });
    if (sessionMode(object?.id) !== mode) throw new ShopError(400, "Invalid payment notification.");
    const order = await query(env, "SELECT * FROM shop_orders WHERE stripe_session_id=?1", object.id).first();
    if (!order) {
      // During checkout creation, allow a matching signed notification to retry after the session ID is saved.
      if (object.client_reference_id && object.client_reference_id === object.metadata?.bloom_order_id) await taggedOrder(env, object.metadata);
      return json({ received: true });
    }
    if (failed) {
      await query(env,
        "UPDATE shop_orders SET status=?1 WHERE stripe_session_id=?2 AND status='pending'", event.type.endsWith("expired") ? "expired" : "failed", object.id).run();
      return json({ received: true });
    }
    const session = await stripe(env, `checkout/sessions/${object.id}?expand[]=line_items`);
    if (session.id !== object.id || session.livemode !== (mode === "live")) throw new ShopError(400, "Payment details did not match this notification.");
    if (session.payment_status !== "paid") return json({ received: true });
    if (order.cart_json) session.line_items = await stripe(env, `checkout/sessions/${object.id}/line_items?limit=100&expand[]=data.price.product`);
    if (!validateSession(session, order, mode)) throw new ShopError(400, "Payment details did not match this order.");
    await confirmOrder(env, order, session);
    // A provider failure returns 503 so Stripe retries; completed deliveries are not repeated.
    await flushDeliveries(env, order.id, mode, session);
    return json({ received: true });
  });
}

function cookieName(id) { return `bw_order_${id.replaceAll("-", "")}`; }
async function authorizedOrder(request, env, mode, id) {
  let token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token && typeof id === "string" && /^[0-9a-f-]{36}$/.test(id)) {
    const prefix = `${cookieName(id)}=`;
    token = (request.headers.get("cookie") || "").split(";").map(part => part.trim()).find(part => part.startsWith(prefix))?.slice(prefix.length);
  }
  const claims = await verifyToken(token, env.BLOOM_SHOP_ACCESS_SECRET);
  if (id && claims.id !== id) throw new ShopError(401, "Please use the access link from your order email.");
  const order = await getOrder(env, claims.id);
  if (!order || order.access_expires_at !== claims.exp || orderMode(order) !== mode) throw new ShopError(404, "We couldn't find that order.");
  return order;
}

export function orderDetails(request, env) {
  return guard(async () => {
    requireMethod(request, "POST"); const { origin, mode } = config(env, request); requireOrigin(request, origin);
    const body = await readJson(request);
    const order = await authorizedOrder(request, env, mode, body.orderId);
    const token = await orderToken(order, env.BLOOM_SHOP_ACCESS_SECRET);
    const headers = { "set-cookie": `${cookieName(order.id)}=${token}; Path=/api/shop; HttpOnly; Secure; SameSite=Strict; Max-Age=1800` };
    const email = await query(env, "SELECT state FROM shop_deliveries WHERE order_id=?1 AND kind='email'", order.id).first();
    const cart = readCart(order);
    if(cart) {
      const items = order.status==="paid" ? cart.map(item=>({id:item.id,title:item.title,version:item.version,
        files:filesFor(item.id,item.version).map(({id,label,kind,frameSizes,bytes})=>({id,label,kind,frameSizes,bytes,url:`/api/shop/download?order=${order.id}&product=${encodeURIComponent(item.id)}&file=${encodeURIComponent(id)}`}))})) : [];
      return json({ok:true,mode,orderId:order.id,status:order.status,title:"Your Bloom Whispers order",productId:order.product_id,filesVersion:"cart",files:[],items,
        amount:order.amount_total,currency:order.currency,sampleFiles:!!order.sample_files,emailSent:email?.state==="sent"},200,headers);
    }
    const version = orderFilesVersion(order);
    const files = order.status === "paid" ? filesFor(order.product_id, version).map(({ id, label, kind, ratio, frameSizes, bytes }) => ({
      id, label, kind, ratio, frameSizes, bytes, url: `/api/shop/download?order=${order.id}&file=${id}`,
    })) : [];
    return json({ ok: true, mode, orderId: order.id, status: order.status, productId: order.product_id, title: requireProduct(order.product_id).title,
      sampleFiles: version === "sample", filesVersion: version, amount: order.amount_total, currency: order.currency,
      emailSent: email?.state === "sent", files }, 200, headers);
  });
}

export async function download(request, env) {
  const response = await guard(async () => {
    if (request.method !== "HEAD") requireMethod(request, "GET");
    const { mode } = config(env, request);
    const url = new URL(request.url);
    const order = await authorizedOrder(request, env, mode, url.searchParams.get("order"));
    if (order.status !== "paid") throw new ShopError(403, "Downloads are available for paid orders only.");
    const cart=readCart(order), item=cart?.find(i=>i.id===url.searchParams.get("product"));
    if(cart && !item) throw new ShopError(404, "We couldn't find that file.");
    const file = filesFor(item?.id ?? order.product_id, item?.version ?? orderFilesVersion(order)).find(item => item.id === url.searchParams.get("file"));
    if (!file) throw new ShopError(404, "We couldn't find that file.");
    return fileResponse(request, env.BLOOM_SHOP_FILES, file);
  });
  // HEAD also suppresses the JSON body of an authorization or storage error.
  return request.method === "HEAD" && response.body ? new Response(null, response) : response;
}

export function retryDelivery(request, env) {
  return guard(async () => {
    requireMethod(request, "POST"); const { origin, mode } = config(env, request); requireOrigin(request, origin);
    const body = await readJson(request);
    const order = await authorizedOrder(request, env, mode, body.orderId);
    if (order.status !== "paid") throw new ShopError(403, "Delivery is available for paid orders only.");
    await flushDeliveries(env, order.id, mode);
    return json({ ok: true, message: "Your download email has been sent. Please check your inbox." });
  });
}
