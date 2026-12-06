import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { webcrypto } from "node:crypto";
import { availability, checkout, download, orderDetails, retryDelivery, webhook } from "../server/shop/handlers.mjs";
import { getOrder } from "../server/shop/store.mjs";
import { hmacKey, orderToken, verifyToken } from "../server/shop/security.mjs";

if (!globalThis.crypto) globalThis.crypto = webcrypto;
const ORIGIN = "https://shop-preview.example";
const SECRET = "test-only-access-secret-32-characters-minimum";
const helper = fileURLToPath(new URL("./sqlite-helper.py", import.meta.url));
const migration = readFileSync(new URL("../migrations/0001_shop_pilot.sql", import.meta.url), "utf8");

class D1 {
  constructor(database) { this.database = database; this.execute({ migration }); }
  execute(payload) { return JSON.parse(execFileSync("python3", [helper], { input: JSON.stringify({ database: this.database, ...payload }), encoding: "utf8" })); }
  prepare(sql) {
    const execute = payload => this.execute(payload);
    return { sql, values: [], bind(...values) { return { ...this, values }; },
      async first() { return execute({ statements: [this] })[0].results[0] || null; },
      async all() { return execute({ statements: [this] })[0]; },
      async run() { return execute({ statements: [this] })[0]; } };
  }
  async batch(statements) { return this.execute({ statements }); }
}

function setup(t, overrides = {}) {
  const directory = mkdtempSync(join(tmpdir(), "bw-shop-test-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const files = new Map([["pilot/v1/delivery-test.txt", "A Bloom Whispers delivery test."]]);
  const env = {
    BLOOM_SHOP_PILOT_ENABLED: "true", BLOOM_SHOP_ORIGIN: ORIGIN, STRIPE_SECRET_KEY: "sk_test_example",
    STRIPE_WEBHOOK_SECRET: "whsec_example", BLOOM_SHOP_ACCESS_SECRET: SECRET,
    BLOOM_SHOP_DB: new D1(join(directory, "shop.db")), BLOOM_SHOP_SAMPLE_FILES: "true",
    BLOOM_SHOP_FILES: { async head(key) { return files.has(key) ? { size: files.get(key).length } : null; },
      async get(key) { return files.has(key) ? { body: files.get(key), size: files.get(key).length } : null; } },
    BLOOM_SHOP_STRIPE_PRICE_BW030: "price_BW030", RESEND_API_KEY: "re_example", BLOOM_SHOP_EMAIL_FROM: "Bloom Whispers <downloads@example.com>",
    ...overrides,
  };
  const calls = []; let session; let emailFailures = 0; let priceChanges = {}; let sessionChanges = {};
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    const target = String(url); calls.push({ url: target, options });
    if (target.endsWith("/prices/price_BW030")) return Response.json({ id: "price_BW030", active: true, livemode: false, type: "one_time", currency: "cad", unit_amount: 1499, ...priceChanges });
    if (target.endsWith("/checkout/sessions") && options.method === "POST") {
      const form = options.body;
      session = { id: "cs_test_pilot", livemode: false, mode: "payment", payment_status: "paid", currency: "cad", amount_subtotal: 1499, amount_total: 1499,
        client_reference_id: form.get("client_reference_id"), metadata: { bloom_order_id: form.get("metadata[bloom_order_id]"), bloom_product_id: form.get("metadata[bloom_product_id]") },
        payment_intent: "pi_pilot", customer_details: { email: "buyer@example.com" },
        line_items: { data: [{ quantity: 1, price: { id: "price_BW030" } }] } };
      return Response.json({ id: session.id, livemode: false, url: "https://checkout.stripe.com/c/pay/cs_test_pilot" });
    }
    if (target.includes("/checkout/sessions/cs_test_pilot?")) return Response.json({ ...session, ...sessionChanges });
    if (target === "https://api.resend.com/emails") { if (emailFailures-- > 0) return Response.json({ error: "temporary" }, { status: 503 }); return Response.json({ id: "email_pilot" }); }
    if (target.startsWith("https://www.google-analytics.com/debug/mp/collect")) return Response.json({ validationMessages: [] });
    if (target.includes("api.pinterest.com")) return Response.json({ num_events_received: 1, num_events_processed: 1 });
    throw new Error(`Unexpected provider URL: ${target}`);
  });
  return { env, files, calls, get session() { return session; }, failEmail(count = 1) { emailFailures = count; }, changePrice(value) { priceChanges = value; }, changeSession(value) { sessionChanges = value; } };
}

function post(path, body = {}, token) {
  return new Request(`${ORIGIN}/api/shop/${path}`, { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
}

async function eventRequest(env, type = "checkout.session.completed", object = { id: "cs_test_pilot" }, extra = {}) {
  const raw = JSON.stringify({ id: "evt_pilot", type, livemode: false, data: { object }, ...extra });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = Buffer.from(await crypto.subtle.sign("HMAC", await hmacKey(env.STRIPE_WEBHOOK_SECRET), new TextEncoder().encode(`${timestamp}.${raw}`))).toString("hex");
  return new Request(`${ORIGIN}/api/shop/webhook`, { method: "POST", headers: { "stripe-signature": `t=${timestamp},v1=${signature}` }, body: raw });
}

async function start(fixture, body = {}) {
  const response = await checkout(post("checkout", { productId: "BW-030", ...body }), fixture.env);
  assert.equal(response.status, 200, await response.clone().text());
  const order = await getOrder(fixture.env, fixture.session.metadata.bloom_order_id);
  return { order, token: await orderToken(order, fixture.env.BLOOM_SHOP_ACCESS_SECRET) };
}

test("a signed test payment creates one paid order, emails access and streams a private file", async t => {
  const f = setup(t); const { order, token } = await start(f);
  assert.equal((await getOrder(f.env, order.id)).status, "pending");
  assert.equal((await webhook(await eventRequest(f.env), f.env)).status, 200);
  assert.equal((await getOrder(f.env, order.id)).status, "paid");
  const email = f.calls.find(call => call.url.includes("resend"));
  assert.ok(JSON.parse(email.options.body).text.includes("/shop/order/#access="));
  const details = await orderDetails(post("order", {}, token), f.env);
  assert.match(details.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
  const data = await details.json(); assert.equal(data.files.length, 1); assert.equal(data.emailSent, true);
  assert.equal(JSON.stringify(data).includes("buyer@example.com"), false);
  const cookie = details.headers.get("set-cookie").split(";")[0];
  const file = await download(new Request(`${ORIGIN}${data.files[0].url}`, { headers: { cookie } }), f.env);
  assert.equal(file.status, 200); assert.match(file.headers.get("cache-control"), /no-store/);
  assert.equal(await file.text(), "A Bloom Whispers delivery test.");
});

test("repeat and concurrent webhooks cannot send duplicate completed deliveries", async t => {
  const f = setup(t); await start(f);
  const results = await Promise.all([webhook(await eventRequest(f.env), f.env), webhook(await eventRequest(f.env), f.env)]);
  assert.ok(results.some(result => result.status === 200));
  assert.equal((await webhook(await eventRequest(f.env), f.env)).status, 200);
  assert.equal(f.calls.filter(call => call.url.includes("resend")).length, 1);
});

test("a failed email leaves a paid order and retryable delivery without recreating a payment", async t => {
  const f = setup(t); const { order, token } = await start(f); f.failEmail();
  assert.equal((await webhook(await eventRequest(f.env), f.env)).status, 503);
  assert.equal((await getOrder(f.env, order.id)).status, "paid");
  assert.equal((await retryDelivery(post("retry-delivery", {}, token), f.env)).status, 200);
  assert.equal((await webhook(await eventRequest(f.env), f.env)).status, 200);
  assert.equal(f.calls.filter(call => call.url.endsWith("/checkout/sessions")).length, 1);
  assert.equal(f.calls.filter(call => call.url.includes("resend")).length, 2);
});

test("unpaid sessions and return-page visits never unlock downloads", async t => {
  const f = setup(t); const { token } = await start(f); f.changeSession({ payment_status: "unpaid" });
  assert.equal((await webhook(await eventRequest(f.env), f.env)).status, 200);
  const details = await (await orderDetails(post("order", {}, token), f.env)).json();
  assert.equal(details.status, "pending"); assert.deepEqual(details.files, []);
  assert.equal(f.calls.filter(call => call.url.includes("resend")).length, 0);
});

test("missing, forged, expired and cross-order capabilities are rejected", async t => {
  const f = setup(t); const { order, token } = await start(f);
  assert.equal((await orderDetails(post("order"), f.env)).status, 401);
  assert.equal((await orderDetails(post("order", {}, `${token}forged`), f.env)).status, 401);
  const expired = await orderToken({ ...order, access_expires_at: Math.floor(Date.now() / 1000) - 1 }, SECRET);
  assert.equal((await orderDetails(post("order", {}, expired), f.env)).status, 401);
  assert.equal((await orderDetails(post("order", { orderId: crypto.randomUUID() }, token), f.env)).status, 401);
  await assert.rejects(verifyToken(token, "another-secret-with-32-characters"));
});

test("direct file requests and attempts to traverse R2 keys are denied", async t => {
  const f = setup(t); const { order, token } = await start(f);
  assert.equal((await download(new Request(`${ORIGIN}/api/shop/download?order=${order.id}&file=sample`), f.env)).status, 401);
  assert.equal((await download(new Request(`${ORIGIN}/api/shop/download?order=${order.id}&file=sample`, { headers: { authorization: `Bearer ${token}` } }), f.env)).status, 403);
  await webhook(await eventRequest(f.env), f.env);
  assert.equal((await download(new Request(`${ORIGIN}/api/shop/download?order=${order.id}&file=../../secrets`, { headers: { authorization: `Bearer ${token}` } }), f.env)).status, 404);
});

test("a full refund revokes existing links and cannot be undone by an older payment event", async t => {
  const f = setup(t); const { order, token } = await start(f);
  await webhook(await eventRequest(f.env), f.env);
  await webhook(await eventRequest(f.env, "charge.refunded", { payment_intent: "pi_pilot", amount_refunded: 1499 }), f.env);
  await webhook(await eventRequest(f.env), f.env);
  assert.equal((await getOrder(f.env, order.id)).status, "refunded");
  assert.equal((await download(new Request(`${ORIGIN}/api/shop/download?order=${order.id}&file=sample`, { headers: { authorization: `Bearer ${token}` } }), f.env)).status, 403);
  assert.equal(f.calls.filter(call => call.url.includes("resend")).length, 1);
});

test("refunds arriving before completion are remembered; partial refunds retain access", async t => {
  const f = setup(t); const { order } = await start(f);
  await webhook(await eventRequest(f.env, "charge.refunded", { payment_intent: "pi_pilot", amount_refunded: 1499 }), f.env);
  await webhook(await eventRequest(f.env), f.env);
  assert.equal((await getOrder(f.env, order.id)).status, "refunded");
  assert.equal(f.calls.filter(call => call.url.includes("resend")).length, 0);
});

test("a partial refund does not revoke the order", async t => {
  const f = setup(t); const { order } = await start(f); await webhook(await eventRequest(f.env), f.env);
  await webhook(await eventRequest(f.env, "charge.refunded", { payment_intent: "pi_pilot", amount_refunded: 200 }), f.env);
  assert.equal((await getOrder(f.env, order.id)).status, "paid");
});

test("invalid and stale webhook signatures are rejected before provider requests", async t => {
  const f = setup(t);
  const bad = new Request(`${ORIGIN}/api/shop/webhook`, { method: "POST", body: "{}", headers: { "stripe-signature": "t=1,v1=" + "0".repeat(64) } });
  assert.equal((await webhook(bad, f.env)).status, 400); assert.equal(f.calls.length, 0);
  const signed = await eventRequest(f.env);
  assert.equal((await webhook(new Request(signed.url, { method: "POST", headers: signed.headers, body: "tampered" }), f.env)).status, 400);
});

test("both live keys and signed live-mode events fail closed", async t => {
  const f = setup(t);
  assert.equal((await checkout(post("checkout", { productId: "BW-030" }), { ...f.env, STRIPE_SECRET_KEY: "sk_live_example" })).status, 503);
  assert.equal((await webhook(await eventRequest(f.env, "checkout.session.completed", { id: "cs_live_example" }, { livemode: true }), f.env)).status, 400);
  assert.equal(f.calls.length, 0);
});

test("missing artwork, delivery settings, feature flags and wrong prices block checkout", async t => {
  const f = setup(t);
  for (const override of [{ BLOOM_SHOP_PILOT_ENABLED: "false" }, { RESEND_API_KEY: "" }, { BLOOM_SHOP_ACCESS_SECRET: "short" }, { BLOOM_SHOP_SAMPLE_FILES: "false" }])
    assert.equal((await checkout(post("checkout", { productId: "BW-030" }), { ...f.env, ...override })).status, 503);
  f.changePrice({ unit_amount: 100 });
  assert.equal((await checkout(post("checkout", { productId: "BW-030" }), f.env)).status, 503);
  assert.equal(f.calls.filter(call => call.url.endsWith("/checkout/sessions")).length, 0);
});

test("browser-controlled prices and redirects cannot change the Stripe session", async t => {
  const f = setup(t);
  await start(f, { amount: 1, currency: "usd", success_url: "https://evil.example", quantity: 100 });
  const form = f.calls.find(call => call.url.endsWith("/checkout/sessions")).options.body;
  assert.equal(form.get("line_items[0][price]"), "price_BW030"); assert.equal(form.get("line_items[0][quantity]"), "1");
  assert.equal(new URL(form.get("success_url")).origin, ORIGIN);
});

test("cross-origin POSTs, malformed bodies and unsupported methods fail safely", async t => {
  const f = setup(t);
  const crossOrigin = new Request(`${ORIGIN}/api/shop/checkout`, { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/json" }, body: "{}" });
  assert.equal((await checkout(crossOrigin, f.env)).status, 403);
  assert.equal((await checkout(new Request(`${ORIGIN}/api/shop/checkout`), f.env)).status, 405);
  const huge = new Request(`${ORIGIN}/api/shop/checkout`, { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json" }, body: "x".repeat(5000) });
  assert.equal((await checkout(huge, f.env)).status, 413);
  assert.equal(f.calls.length, 0);
});

test("a paid session with a different product or quantity cannot fulfill the order", async t => {
  const f = setup(t); const { order } = await start(f);
  f.changeSession({ line_items: { data: [{ quantity: 2, price: { id: "price_BW030" } }] } });
  assert.equal((await webhook(await eventRequest(f.env), f.env)).status, 400);
  assert.equal((await getOrder(f.env, order.id)).status, "pending");
});

test("declining measurement discards attribution and makes no ad-platform requests", async t => {
  const f = setup(t, { BLOOM_SHOP_GA_MEASUREMENT_ID: "G-EXAMPLE", BLOOM_SHOP_GA_API_SECRET: "secret", BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID: "123", BLOOM_SHOP_PINTEREST_TOKEN: "secret" });
  const { order } = await start(f, { measurementConsent: false, attribution: { gclid: "do-not-store", utm_source: "pinterest" } });
  assert.deepEqual(JSON.parse(order.attribution_json), { consent: false });
  await webhook(await eventRequest(f.env), f.env);
  assert.equal(f.calls.filter(call => /google-analytics|pinterest.com/.test(call.url)).length, 0);
});

test("consented purchases validate GA4 and Pinterest test events with stable order IDs", async t => {
  const f = setup(t, { BLOOM_SHOP_GA_MEASUREMENT_ID: "G-EXAMPLE", BLOOM_SHOP_GA_API_SECRET: "secret", BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID: "123", BLOOM_SHOP_PINTEREST_TOKEN: "secret" });
  const { order, token } = await start(f, { measurementConsent: true, attribution: { utm_source: "pinterest", epik: "click-example", ga_client_id: "123.456" } });
  await webhook(await eventRequest(f.env), f.env); await webhook(await eventRequest(f.env), f.env);
  const google = f.calls.filter(call => call.url.includes("google-analytics")); assert.equal(google.length, 1);
  assert.match(google[0].url, /debug\/mp\/collect/); assert.equal(JSON.parse(google[0].options.body).events[0].params.transaction_id, order.id);
  const pinterest = f.calls.find(call => call.url.includes("api.pinterest.com")); assert.match(pinterest.url, /test=true/);
  const payload = JSON.parse(pinterest.options.body).data[0]; assert.equal(payload.event_id, order.id); assert.equal(payload.user_data.em[0].length, 64);
  for (const call of [...google, pinterest]) { assert.equal(String(call.options.body).includes("buyer@example.com"), false); assert.equal(String(call.options.body).includes(token), false); }
});

test("availability exposes no provider secrets and does not contact Stripe", async t => {
  const f = setup(t); const response = await availability(new Request(`${ORIGIN}/api/shop/availability`), f.env);
  assert.equal(response.status, 200); assert.equal(f.calls.length, 0);
  assert.deepEqual(await response.json(), { ok: true, mode: "test", sampleFiles: true, productId: "BW-030" });
});

test("file selection is frozen on the order when the operator later changes sample mode", async t => {
  const f = setup(t); const { token } = await start(f); await webhook(await eventRequest(f.env), f.env);
  const response = await orderDetails(post("order", {}, token), { ...f.env, BLOOM_SHOP_SAMPLE_FILES: "false" });
  assert.equal((await response.json()).files[0].id, "sample");
});

test("checkout throttling stops repeated attempts before additional provider requests", async t => {
  const f = setup(t); f.changePrice({ unit_amount: 100 });
  for (let attempt = 0; attempt < 6; attempt++)
    assert.equal((await checkout(post("checkout", { productId: "BW-030" }), f.env)).status, 503);
  const calls = f.calls.length;
  assert.equal((await checkout(post("checkout", { productId: "BW-030" }), f.env)).status, 429);
  assert.equal(f.calls.length, calls);
});
