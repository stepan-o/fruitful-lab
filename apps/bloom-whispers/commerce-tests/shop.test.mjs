import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, webcrypto } from "node:crypto";
import { availability, checkout, download, orderDetails, retryDelivery, webhook } from "../server/shop/handlers.mjs";
import { filesFor } from "../server/shop/catalog.mjs";
import { getOrder } from "../server/shop/store.mjs";
import { hmacKey, orderToken, verifyToken } from "../server/shop/security.mjs";

if (!globalThis.crypto) globalThis.crypto = webcrypto;
const ORIGIN = "https://shop-preview.example";
const LIVE_ORIGIN = "https://bloomwhispers.com";
const spiderSample = "Bloom Whispers shop test\nSpider Lily Landscape Japandi (BW-034)\nThis sample confirms delivery for this single-print test order.\n";
const SECRET = "test-only-access-secret-32-characters-minimum";
const helper = fileURLToPath(new URL("./sqlite-helper.py", import.meta.url));
const migrationDirectory = fileURLToPath(new URL("../migrations/", import.meta.url));
const migrations = readdirSync(migrationDirectory).filter(name => name.endsWith(".sql")).sort()
  .map(name => readFileSync(join(migrationDirectory, name), "utf8"));

const galleryPrice = "price_1UoCkcLhC745dbuPwRWF8ly9";
const archives = [
  ["2x3", 236235484, "4 × 6, 8 × 12, 12 × 18 in"],
  ["3x4", 191131504, "6 × 8, 9 × 12, 12 × 16 in"],
  ["4x5", 184168953, "4 × 5, 8 × 10, 12 × 15 in"],
  ["5x7", 204343883, "5 × 7, 10 × 14 in"],
  ["11x14", 168476752, "11 × 14 in"],
  ["ISO", 206773387, "A5, A4, A3"],
];
const versionTwoFiles = [
  ...archives.map(([ratio, bytes, frameSizes]) => {
    const id = "prints-" + ratio.toLowerCase();
    return { id, ratio, bytes, frameSizes, kind: "prints", key: `BW-030/v2/${id}.zip` };
  }),
  { id: "sizes", bytes: 33911, kind: "guide", key: "BW-030/v2/size-guide.pdf" },
  { id: "printing", bytes: 25351, kind: "guide", key: "BW-030/v2/printing-guide.pdf" },
];

function addVersionTwoFiles(files) {
  // Mock R2's declared sizes independently of the tiny body markers used in unit tests.
  for (const { key, bytes } of versionTwoFiles) files.set(key, { size: bytes, body: key });
}

class D1 {
  constructor(database, schema) { this.database = database; this.execute({ migration: schema.join("\n") }); }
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

function setup(t, overrides = {}, schema = migrations, measure) {
  const directory = mkdtempSync(join(tmpdir(), "bw-shop-test-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const files = new Map([
    ["pilot/v1/delivery-test.txt", "A Bloom Whispers delivery test."],
    ["BW-034/sample/spider-lily-test.txt", spiderSample],
  ]);
  function object(key) {
    const value = files.get(key);
    if (!value) return null;
    const item = typeof value === "string" ? { body: value, size: Buffer.byteLength(value) } : value;
    const etag = item.etag ?? createHash("sha256").update(item.body).digest("hex");
    return { ...item, etag, httpEtag: `"${etag}"` };
  }
  const env = {
    BLOOM_SHOP_PILOT_ENABLED: "true", BLOOM_SHOP_ORIGIN: ORIGIN, STRIPE_SECRET_KEY: "sk_test_example",
    STRIPE_WEBHOOK_SECRET: "whsec_example", BLOOM_SHOP_ACCESS_SECRET: SECRET,
    BLOOM_SHOP_DB: new D1(join(directory, "shop.db"), schema), BLOOM_SHOP_SAMPLE_FILES: "true",
    BLOOM_SHOP_FILES: {
      async head(key) {
        const value = object(key);
        return value && { size: value.size, etag: value.etag, httpEtag: value.httpEtag };
      },
      async get(key, options = {}) {
        const value = object(key);
        if (!value) return null;
        if (options.onlyIf && options.onlyIf.etagMatches !== value.etag) return this.head(key);
        if (!options.range) return value;
        const { offset, length } = options.range;
        return { ...value, range: { offset, length }, body: Buffer.from(value.body).subarray(offset, offset + length) };
      },
    },
    BLOOM_SHOP_STRIPE_PRICE_BW030: "price_BW030", RESEND_API_KEY: "re_example", BLOOM_SHOP_EMAIL_FROM: "Bloom Whispers <downloads@example.com>",
    ...overrides,
  };
  const calls = []; let session; let sessionNumber = 0; let emailFailures = 0; let googleFailures = 0; let priceChanges = {}; let sessionChanges = {}; let expandAtCreation = true;
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    const target = String(url); calls.push({ url: target, options });
    const liveStripe = /^Bearer (sk|rk)_live_/.test(options.headers?.authorization ?? "");
    const singlePrices = { price_BW034: "BW-034", price_BW036: "BW-036" };
    const single = singlePrices[new URL(target).pathname.split("/").pop()];
    if (single && target.includes("/prices/")) return Response.json({
      id: "price_" + single.replace("-", ""), active: true, livemode: liveStripe, type: "one_time",
      currency: "usd", unit_amount: 449, tax_behavior: "inclusive", metadata: { bloom_product_id: single }, ...priceChanges,
    });
    if (target.endsWith("/prices/" + galleryPrice)) return Response.json({
      id: galleryPrice, active: true, livemode: true, type: "one_time", currency: "usd", unit_amount: 1499,
      tax_behavior: "inclusive", metadata: { bloom_product_id: "BW-030" }, ...priceChanges,
    });
    if (target.endsWith("/prices/price_BW030")) return Response.json({ id: "price_BW030", active: true, livemode: false, type: "one_time", currency: "cad", unit_amount: 1499, ...priceChanges });
    if (target.endsWith("/checkout/sessions") && options.method === "POST") {
      const form = options.body;
      const suffix = ++sessionNumber === 1 ? "" : String(sessionNumber);
      const inline = form.has("line_items[0][price_data][unit_amount]");
      const fixedAmount = singlePrices[form.get("line_items[0][price]")] ? 449 : 1499;
      const amount = inline ? Number(form.get("line_items[0][price_data][unit_amount]")) : fixedAmount;
      const price = inline
        ? { id: `price_Inline${sessionNumber}`, type: "one_time", livemode: false, unit_amount: amount,
          currency: form.get("line_items[0][price_data][currency]"),
          product: { metadata: { bloom_product_id: form.get("line_items[0][price_data][product_data][metadata][bloom_product_id]") } }, ...priceChanges }
        : { id: form.get("line_items[0][price]") };
      session = { id: (liveStripe ? "cs_live_shop" : "cs_test_pilot") + suffix, livemode: liveStripe, mode: "payment", payment_status: "paid", currency: liveStripe ? "usd" : "cad", amount_subtotal: amount, amount_total: amount,
        ...(liveStripe ? { total_details: { amount_tax: 0 } } : {}),
        client_reference_id: form.get("client_reference_id"), metadata: { bloom_order_id: form.get("metadata[bloom_order_id]"), bloom_product_id: form.get("metadata[bloom_product_id]") },
        payment_intent: "pi_pilot" + suffix, customer_details: { email: "buyer@example.com" },
        line_items: { data: [{ quantity: 1, price }], has_more: false } };
      return Response.json({ id: session.id, livemode: session.livemode, url: "https://checkout.stripe.com/c/pay/" + session.id,
        ...(expandAtCreation && form.has("expand[]") ? { line_items: session.line_items } : {}) });
    }
    if (session && target.includes(`/checkout/sessions/${session.id}/line_items?`)) return Response.json(session.line_items);
    if (session && new URL(target).pathname === `/v1/checkout/sessions/${session.id}`) return Response.json({ ...session, ...sessionChanges });
    if (target === "https://api.resend.com/emails") { if (emailFailures-- > 0) return Response.json({ error: "temporary" }, { status: 503 }); return Response.json({ id: "email_pilot" }); }
    if (measure && ["www.google-analytics.com", "api.pinterest.com"].includes(new URL(target).hostname)) return measure(new URL(target), options);
    if (target.startsWith("https://www.google-analytics.com/debug/mp/collect")) {
      const { client_id } = JSON.parse(options.body);
      const validationMessages = /^[1-9]\d*\.[1-9]\d*$/.test(client_id) ? [] : [{ fieldPath: "client_id", validationCode: "VALUE_INVALID" }];
      return Response.json({ validationMessages });
    }
    if (target.startsWith("https://www.google-analytics.com/mp/collect?")) return new Response(null, { status: googleFailures-- > 0 ? 503 : 204 });
    if (target.includes("api.pinterest.com")) return Response.json({ num_events_received: 1, num_events_processed: 1 });
    throw new Error(`Unexpected provider URL: ${target}`);
  });
  return { env, files, calls, get session() { return session; }, omitExpandedLine() { expandAtCreation = false; }, failEmail(count = 1) { emailFailures = count; }, failGoogle() { googleFailures = 1; }, changePrice(value) { priceChanges = value; }, changeSession(value) { sessionChanges = value; } };
}

function post(path, body = {}, token, origin = ORIGIN) {
  return new Request(`${origin}/api/shop/${path}`, { method: "POST", headers: { origin, "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
}

async function eventRequest(env, type = "checkout.session.completed", object = { id: "cs_test_pilot" }, extra = {}) {
  const raw = JSON.stringify({ id: "evt_pilot", type, livemode: false, data: { object }, ...extra });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = Buffer.from(await crypto.subtle.sign("HMAC", await hmacKey(env.STRIPE_WEBHOOK_SECRET), new TextEncoder().encode(`${timestamp}.${raw}`))).toString("hex");
  return new Request(`${env.BLOOM_SHOP_ORIGIN}/api/shop/webhook`, { method: "POST", headers: { "stripe-signature": `t=${timestamp},v1=${signature}` }, body: raw });
}

async function start(fixture, body = {}, cookie) {
  const request = post("checkout", { productId: "BW-030", ...body }, undefined, fixture.env.BLOOM_SHOP_ORIGIN);
  if (cookie) request.headers.set("cookie",cookie);
  const response = await checkout(request, fixture.env);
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

test("a tagged refund arriving before payment confirmation prevents delivery", async t => {
  const f = setup(t); const { order } = await start(f);
  const form = f.calls.find(call => call.url.endsWith("/checkout/sessions")).options.body;
  const metadata = { bloom_order_id: form.get("payment_intent_data[metadata][bloom_order_id]"),
    bloom_product_id: form.get("payment_intent_data[metadata][bloom_product_id]") };
  assert.deepEqual(metadata, { bloom_order_id: order.id, bloom_product_id: order.product_id });
  const charge = { metadata, payment_intent: "pi_pilot", amount_refunded: 1499 };
  assert.equal((await webhook(await eventRequest(f.env, "charge.refunded", charge), f.env)).status, 200);
  assert.equal((await webhook(await eventRequest(f.env, "checkout.session.async_payment_succeeded", { id: f.session.id }), f.env)).status, 200);
  await webhook(await eventRequest(f.env), f.env);
  assert.equal((await getOrder(f.env, order.id)).status, "refunded");
  assert.equal(f.calls.filter(call => call.url.includes("resend")).length, 0);
});

test("shared-account notifications for other orders cause no provider calls or database writes", async t => {
  const f = setup(t); const { order } = await start(f);
  const db = f.env.BLOOM_SHOP_DB;
  const executions = t.mock.method(db, "execute");
  f.calls.length = 0;
  const foreign = { id: "cs_test_other", client_reference_id: "unrelated", metadata: {} };
  for (const type of ["checkout.session.completed", "checkout.session.async_payment_succeeded",
    "checkout.session.expired", "checkout.session.async_payment_failed"]) {
    assert.equal((await webhook(await eventRequest(f.env, type, foreign), f.env)).status, 200);
  }
  for (const metadata of [undefined, { bloom_order_id: order.id, bloom_product_id: "other" }]) {
    const charge = { metadata, payment_intent: "pi_other", amount_refunded: 100 };
    assert.equal((await webhook(await eventRequest(f.env, "charge.refunded", charge), f.env)).status, 200);
  }
  assert.equal(f.calls.length, 0);
  assert.ok(executions.mock.calls.every(({ arguments: [payload] }) =>
    payload.statements.every(statement => /^SELECT\b/i.test(statement.sql))));
});

test("a charge with matching shop metadata must belong to the order's checkout session", async t => {
  const f = setup(t); await start(f);
  const charge = { metadata: f.session.metadata, payment_intent: "pi_other", amount_refunded: 1499 };
  assert.equal((await webhook(await eventRequest(f.env, "charge.refunded", charge), f.env)).status, 200);
  const refund = await f.env.BLOOM_SHOP_DB.prepare("SELECT * FROM shop_refunds").first();
  assert.equal(refund, null);
});

test("an early Bloom notification retries while checkout persists its session ID", async t => {
  const f = setup(t); const { order } = await start(f);
  await f.env.BLOOM_SHOP_DB.prepare("UPDATE shop_orders SET stripe_session_id=NULL WHERE id=?1").bind(order.id).run();
  const event = () => eventRequest(f.env, "checkout.session.completed", f.session);
  assert.equal((await webhook(await event(), f.env)).status, 503);
  await f.env.BLOOM_SHOP_DB.prepare("UPDATE shop_orders SET stripe_session_id=?1 WHERE id=?2").bind(f.session.id, order.id).run();
  assert.equal((await webhook(await event(), f.env)).status, 200);
  assert.equal((await getOrder(f.env, order.id)).status, "paid");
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

test("the pilot rejects both live keys and signed live-mode events", async t => {
  const f = setup(t);
  assert.equal((await checkout(post("checkout", { productId: "BW-030" }), { ...f.env, STRIPE_SECRET_KEY: "sk_live_example" })).status, 503);
  assert.equal((await webhook(await eventRequest(f.env, "checkout.session.completed", { id: "cs_live_example" }, { livemode: true }), f.env)).status, 400);
  assert.equal(f.calls.length, 0);
});

function liveFixture(t, overrides = {}, measure) {
  const f = setup(t, {
    BLOOM_SHOP_PILOT_ENABLED: "false", BLOOM_SHOP_LIVE_ENABLED: "true", BLOOM_SHOP_ORIGIN: LIVE_ORIGIN,
    STRIPE_SECRET_KEY: "rk_live_example", BLOOM_SHOP_AUTOMATIC_TAX: "false",
    BLOOM_SHOP_GA_MEASUREMENT_ID: "G-EXAMPLE", BLOOM_SHOP_GA_API_SECRET: "example",
    BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID: "123", BLOOM_SHOP_PINTEREST_TOKEN: "example",
    ...overrides,
  }, migrations, measure);
  addVersionTwoFiles(f.files);
  return f;
}

function livePayment(f) {
  return eventRequest(f.env, "checkout.session.completed", { id: f.session.id }, { livemode: true });
}

test("cart and direct checkout send the same Bloom Whispers branding only on session creation", async t => {
  const f = liveFixture(t, { BLOOM_SHOP_CART_ENABLED: "true" });
  await start(f, { productIds: ["BW-030"] });
  await start(f, { productId: "BW-030" });

  const stripeCalls = f.calls.filter(call => new URL(call.url).hostname === "api.stripe.com");
  const writes = stripeCalls.filter(call => call.options.method === "POST");
  assert.equal(writes.length, 2);
  for (const { url, options } of writes) {
    assert.equal(url, "https://api.stripe.com/v1/checkout/sessions");
    assert.equal(options.headers["Stripe-Version"], "2025-09-30.clover");
    assert.equal(options.body.get("line_items[0][price]"), galleryPrice);
    const branding = [...options.body].filter(([key]) => key.startsWith("branding_settings"));
    assert.deepEqual(Object.fromEntries(branding), {
      "branding_settings[display_name]": "Bloom Whispers",
      "branding_settings[logo][type]": "url",
      "branding_settings[logo][url]": "https://bloomwhispers.com/assets/bloom%20whispers%20assets%20logo.png",
      "branding_settings[button_color]": "#203f35",
      "branding_settings[background_color]": "#fffdf7",
      "branding_settings[border_style]": "rounded",
    });
  }
  assert.deepEqual(writes.map(({ options }) => new URL(options.body.get("cancel_url")).searchParams.get("cart")), ["open", null]);
});

test("live checkout delivers the approved USD 14.99 bundle and reports one consented purchase", async t => {
  const f = liveFixture(t, { BLOOM_SHOP_AUTOMATIC_TAX: "true" });
  const availabilityResponse = await availability(new Request(LIVE_ORIGIN + "/api/shop/availability"), f.env);
  assert.deepEqual(await availabilityResponse.json(), { ok: true, mode: "live", sampleFiles: false, productId: "BW-030" });

  const { order, token } = await start(f, { measurementConsent: true, amount: 1, sampleFiles: true });
  assert.equal(order.files_version, "v2");
  assert.equal(order.amount_subtotal, 1499);
  assert.equal(order.currency, "usd");
  assert.equal(order.stripe_price_id, galleryPrice);
  const form = f.calls.find(call => call.url.endsWith("/checkout/sessions")).options.body;
  assert.equal(form.get("line_items[0][price]"), galleryPrice);
  assert.equal(form.get("currency"), "usd");
  assert.equal(form.get("adaptive_pricing[enabled]"), "false");
  assert.equal(form.get("automatic_tax[enabled]"), "true");
  assert.doesNotMatch(form.get("custom_text[submit][message]") || "", /test checkout|no money will be charged/i);

  f.changeSession({ amount_total: 1499, total_details: { amount_tax: 207 } });
  for (let i = 0; i < 2; i++) {
    const response = await webhook(await livePayment(f), f.env);
    assert.equal(response.status, 200, await response.text());
  }
  const receipt = await (await orderDetails(post("order", {}, token, LIVE_ORIGIN), f.env)).json();
  assert.equal(receipt.mode, "live");
  assert.equal(receipt.status, "paid");
  assert.equal(receipt.amount, 1499);
  assert.equal(receipt.sampleFiles, false);
  assert.deepEqual(receipt.files.map(file => file.id), versionTwoFiles.map(file => file.id));
  const emailCalls = f.calls.filter(call => call.url.includes("resend.com"));
  assert.equal(emailCalls.length, 1);
  const email = JSON.parse(emailCalls[0].options.body);
  assert.ok(email.text.includes(LIVE_ORIGIN + "/shop/order/#access="));
  assert.doesNotMatch(email.subject + email.text, /test checkout|test download|no money was charged|sample delivery/i);

  const googleCalls = f.calls.filter(call => call.url.includes("google-analytics.com"));
  assert.equal(googleCalls.length, 1);
  assert.equal(new URL(googleCalls[0].url).pathname, "/mp/collect");
  const payload = JSON.parse(googleCalls[0].options.body);
  assert.equal(payload.validation_behavior, undefined);
  const [{ name, params }] = payload.events;
  assert.equal(name, "purchase");
  assert.equal(params.transaction_id, order.id);
  assert.equal(params.currency, "USD");
  assert.equal(params.value, 12.92);
  assert.equal(params.tax, 2.07);
  assert.equal(params.items[0].item_id, "BW-030");
  assert.equal(f.calls.some(call => call.url.includes("pinterest.com")), false);
});

test("the live cart uses the same USD 14.99 price and rejects stale or incorrectly tagged prices", async t => {
  const f = liveFixture(t, { BLOOM_SHOP_CART_ENABLED: "true" });
  const body = { productIds: ["BW-030"], amount: 1053 };
  for (const invalid of [{ unit_amount: 1053 }, { metadata: { bloom_product_id: "BW-034" } }]) {
    f.changePrice(invalid);
    assert.equal((await checkout(post("checkout", body, undefined, LIVE_ORIGIN), f.env)).status, 503);
  }
  f.changePrice({});
  const { order } = await start(f, body);
  const sessions = f.calls.filter(call => call.url.endsWith("/checkout/sessions"));
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].options.body.get("line_items[0][price]"), galleryPrice);
  assert.equal(order.amount_subtotal, 1499);
  assert.equal(order.currency, "usd");
  assert.equal(JSON.parse(order.cart_json)[0].priceId, galleryPrice);
});

test("an open USD 10.53 checkout still receives the original bundle at the agreed price", async t => {
  const f = liveFixture(t);
  const { order, token } = await start(f);
  await f.env.BLOOM_SHOP_DB.prepare("UPDATE shop_orders SET stripe_price_id='price_previous', amount_subtotal=1053 WHERE id=?1")
    .bind(order.id).run();
  f.changeSession({ amount_subtotal: 1053, amount_total: 1053,
    line_items: { data: [{ quantity: 1, price: { id: "price_previous" } }], has_more: false } });
  assert.equal((await webhook(await livePayment(f), f.env)).status, 200);
  const receipt = await (await orderDetails(post("order", {}, token, LIVE_ORIGIN), f.env)).json();
  assert.equal(receipt.status, "paid");
  assert.equal(receipt.amount, 1053);
  assert.deepEqual(receipt.files.map(file => file.id), versionTwoFiles.map(file => file.id));
});

test("a live retry reports revenue excluding included tax without repeating the email", async t => {
  const f = liveFixture(t, { BLOOM_SHOP_AUTOMATIC_TAX: "true" });
  const { order, token } = await start(f, { measurementConsent: true });
  f.changeSession({ amount_total: 1499, total_details: { amount_tax: 195 } });
  f.failGoogle();
  assert.equal((await webhook(await livePayment(f), f.env)).status, 503);
  assert.equal((await getOrder(f.env, order.id)).status, "paid");
  const retried = await retryDelivery(post("retry-delivery", {}, token, LIVE_ORIGIN), f.env);
  assert.equal(retried.status, 200, await retried.text());
  const googleCalls = f.calls.filter(call => call.url.includes("google-analytics.com"));
  assert.equal(googleCalls.length, 2);
  for (const call of googleCalls) {
    const { params } = JSON.parse(call.options.body).events[0];
    assert.equal(params.value, 13.04);
    assert.equal(params.items[0].price, 13.04);
    assert.equal(params.tax, 1.95);
    assert.equal(params.transaction_id, order.id);
  }
  assert.equal(f.calls.filter(call => call.url.includes("resend.com")).length, 1);
});

test("live checkout rejects exclusive or unspecified bundle prices before creating an order or Stripe session", async t => {
  const f = liveFixture(t);
  for (const taxBehavior of ["exclusive", "unspecified", undefined]) {
    f.changePrice({ tax_behavior: taxBehavior });
    const response = await checkout(post("checkout", { productId: "BW-030" }, undefined, LIVE_ORIGIN), f.env);
    assert.equal(response.status, 503);
  }
  assert.equal(f.calls.some(call => call.url.endsWith("/checkout/sessions")), false);
  assert.equal((await f.env.BLOOM_SHOP_DB.prepare("SELECT COUNT(*) AS n FROM shop_orders").first()).n, 0);
});

test("live checkout needs its own mode, key, host, tax setting, full artwork and approved product price", async t => {
  const f = liveFixture(t);
  const open = (env = f.env, id = "BW-030", origin = LIVE_ORIGIN) =>
    checkout(post("checkout", { productId: id }, undefined, origin), env);
  for (const override of [
    { BLOOM_SHOP_PILOT_ENABLED: "true" }, { BLOOM_SHOP_LIVE_ENABLED: "false" },
    { STRIPE_SECRET_KEY: "sk_test_example" }, { BLOOM_SHOP_AUTOMATIC_TAX: undefined },
    { BLOOM_SHOP_ORIGIN: ORIGIN },
  ]) {
    assert.ok((await open({ ...f.env, ...override })).status >= 400);
  }
  assert.ok((await open(f.env, "BW-030", ORIGIN)).status >= 400);
  assert.ok((await open(f.env, "BW-034")).status >= 400);
  f.files.delete(versionTwoFiles[0].key);
  assert.ok((await open()).status >= 400);
  assert.equal(f.calls.length, 0);
  addVersionTwoFiles(f.files);
  for (const wrongPrice of [{ livemode: false }, { unit_amount: 549 }, { currency: "cad" }]) {
    f.changePrice(wrongPrice);
    assert.ok((await open()).status >= 400);
  }
  assert.equal(f.calls.some(call => call.url.endsWith("/checkout/sessions")), false);
});

test("only a matching live payment can unlock files and declined measurement stays private", async t => {
  const f = liveFixture(t);
  const { order } = await start(f, { measurementConsent: false });
  assert.equal((await webhook(await eventRequest(f.env), f.env)).status, 400);
  const wrongMode = await eventRequest(f.env, "checkout.session.completed", { id: f.session.id }, { livemode: false });
  assert.equal((await webhook(wrongMode, f.env)).status, 400);
  f.changeSession({ livemode: false });
  assert.equal((await webhook(await livePayment(f), f.env)).status, 400);
  assert.equal((await getOrder(f.env, order.id)).status, "pending");
  f.changeSession({});
  const response = await webhook(await livePayment(f), f.env);
  assert.equal(response.status, 200, await response.text());
  assert.equal((await getOrder(f.env, order.id)).status, "paid");
  assert.equal(f.calls.some(call => /google-analytics|pinterest.com/.test(call.url)), false);
});

test("a pilot receipt cannot retry a delivery or unlock files from the live shop", async t => {
  const f = liveFixture(t);
  const pilot = { ...f.env, BLOOM_SHOP_PILOT_ENABLED: "true", BLOOM_SHOP_LIVE_ENABLED: "false",
    STRIPE_SECRET_KEY: "sk_test_example", BLOOM_SHOP_ORIGIN: ORIGIN };
  const started = await checkout(post("checkout", { productId: "BW-030", measurementConsent: true }), pilot);
  assert.equal(started.status, 200);
  f.failEmail();
  assert.equal((await webhook(await eventRequest(pilot), pilot)).status, 503);
  const order = await getOrder(pilot, f.session.metadata.bloom_order_id);
  const token = await orderToken(order, SECRET);
  const requestCount = f.calls.length;
  assert.equal((await orderDetails(post("order", {}, token, LIVE_ORIGIN), f.env)).status, 404);
  assert.equal((await retryDelivery(post("retry-delivery", {}, token, LIVE_ORIGIN), f.env)).status, 404);
  const file = new Request(`${LIVE_ORIGIN}/api/shop/download?order=${order.id}&file=sample`, {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal((await download(file, f.env)).status, 404);
  assert.equal(f.calls.length, requestCount);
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
  assert.equal(JSON.parse(google[0].options.body).client_id, "123.456");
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

function getFile(f, order, token, id) {
  const url = new URL("/api/shop/download", ORIGIN);
  url.searchParams.set("order", order.id);
  url.searchParams.set("file", id);
  return download(new Request(url, { headers: { authorization: `Bearer ${token}` } }), f.env);
}

test("a paid buyer can inspect a file and resume at the first missing byte", async t => {
  const f = setup(t);
  const { order, token } = await start(f);
  await webhook(await eventRequest(f.env), f.env);
  const url = `${ORIGIN}/api/shop/download?order=${order.id}&file=sample`;
  const fetchFile = (extra = {}, method = "GET") => download(new Request(url, {
    method, headers: { authorization: `Bearer ${token}`, ...extra },
  }), f.env);
  const sample = f.files.get("pilot/v1/delivery-test.txt");
  const get = t.mock.method(f.env.BLOOM_SHOP_FILES, "get");
  const head = await fetchFile({ range: "bytes=3-4" }, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(head.body, null);
  assert.equal(head.headers.get("content-length"), String(sample.length));
  assert.equal(head.headers.get("accept-ranges"), "bytes");
  const etag = head.headers.get("etag");
  assert.match(etag, /^"[\da-f]+"$/);
  assert.equal(get.mock.callCount(), 0);

  async function part(range, start, end, validator) {
    const response = await fetchFile({ range, ...(validator ? { "if-range": validator } : {}) });
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("content-range"), `bytes ${start}-${end}/${sample.length}`);
    assert.equal(response.headers.get("content-length"), String(end - start + 1));
    assert.equal(response.headers.get("etag"), etag);
    assert.match(response.headers.get("cache-control"), /private, no-store/);
    assert.deepEqual(get.mock.calls.at(-1).arguments[1], {
      range: { offset: start, length: end - start + 1 }, onlyIf: { etagMatches: etag.slice(1, -1) },
    });
    const text = await response.text();
    assert.equal(text, sample.slice(start, end + 1));
    return text;
  }
  const first = await part("bytes=0-6", 0, 6);
  assert.equal(first + await part("bytes=7-", 7, sample.length - 1, etag), sample);
  await part("bytes=-4", sample.length - 4, sample.length - 1);
  await part("bytes=7-999999", 7, sample.length - 1);
  for (const range of ["bytes=-0", `bytes=${sample.length}-`]) {
    const response = await fetchFile({ range });
    assert.equal(response.status, 416);
    assert.equal(response.headers.get("content-range"), `bytes */${sample.length}`);
    assert.equal(await response.text(), "");
  }
  for (const extra of [
    { range: "items=0-2" }, { range: "bytes=0-2,3-5" }, { range: "bytes=-" },
    { range: "bytes=1-", "if-range": '"old"' }, { range: "bytes=1-", "if-range": `W/${etag}` },
  ]) {
    const full = await fetchFile(extra);
    assert.equal(full.status, 200);
    assert.equal(full.headers.get("content-range"), null);
    assert.equal(await full.text(), sample);
  }
});

test("a file replaced during a conditional range read restarts with its new contents", async t => {
  const f = setup(t);
  const { order, token } = await start(f);
  await webhook(await eventRequest(f.env), f.env);
  const bucket = f.env.BLOOM_SHOP_FILES;
  const originalGet = bucket.get.bind(bucket);
  const key = "pilot/v1/delivery-test.txt";
  const before = await bucket.head(key);
  const replacement = "X".repeat(before.size);
  t.mock.method(bucket, "get", async (id, options) => {
    if (options?.range) f.files.set(key, replacement);
    return originalGet(id, options);
  });
  const response = await download(new Request(`${ORIGIN}/api/shop/download?order=${order.id}&file=sample`, {
    headers: { authorization: `Bearer ${token}`, range: "bytes=5-", "if-range": before.httpEtag },
  }), f.env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-range"), null);
  assert.notEqual(response.headers.get("etag"), before.httpEtag);
  assert.equal(await response.text(), replacement);
});

test("range and metadata reads require a current paid order before accessing storage", async t => {
  const f = setup(t);
  const { order, token } = await start(f);
  const url = `${ORIGIN}/api/shop/download?order=${order.id}&file=sample`;
  const head = t.mock.method(f.env.BLOOM_SHOP_FILES, "head");
  const get = t.mock.method(f.env.BLOOM_SHOP_FILES, "get");
  async function denied(capability, status) {
    for (const method of ["HEAD", "GET"]) {
      const headers = { range: "bytes=0-9" };
      if (capability) headers.authorization = `Bearer ${capability}`;
      const response = await download(new Request(url, { method, headers }), f.env);
      assert.equal(response.status, status);
      assert.equal(response.headers.get("etag"), null);
      assert.equal(response.headers.get("content-range"), null);
      if (method === "HEAD") assert.equal(response.body, null);
    }
  }
  await denied(null, 401);
  await denied(token, 403);
  await webhook(await eventRequest(f.env), f.env);
  const expired = await orderToken({ ...order, access_expires_at: Math.floor(Date.now() / 1000) - 1 }, SECRET);
  await denied(expired, 401);
  await webhook(await eventRequest(f.env, "charge.refunded", { payment_intent: "pi_pilot", amount_refunded: 1499 }), f.env);
  await denied(token, 403);
  assert.equal(head.mock.callCount(), 0);
  assert.equal(get.mock.callCount(), 0);
});

test("migrating existing paid orders preserves their sample or full v1 downloads", async t => {
  const f = setup(t, {}, migrations.slice(0, 1));
  const db = f.env.BLOOM_SHOP_DB;
  const now = Math.floor(Date.now() / 1000);
  const legacy = [];
  for (const sample of [0, 1]) {
    const id = crypto.randomUUID();
    await db.prepare(`INSERT INTO shop_orders
      (id, product_id, stripe_price_id, status, amount_subtotal, amount_total, currency, sample_files, created_at, access_expires_at)
      VALUES (?1, 'BW-030', 'price_BW030', 'paid', 1499, 1499, 'cad', ?2, ?3, ?4)`).bind(id, sample, now, now + 3600).run();
    legacy.push(id);
  }
  db.execute({ migration: migrations.slice(1).join("\n") });
  f.files.set("BW-030/v1/print-files.zip", "historical master");
  f.files.set("BW-030/v1/size-guide.pdf", "historical size guide");
  addVersionTwoFiles(f.files);
  for (const [sample, id] of legacy.entries()) {
    const order = await getOrder(f.env, id);
    const token = await orderToken(order, SECRET);
    const details = await (await orderDetails(post("order", {}, token), f.env)).json();
    assert.equal(order.files_version, sample ? "sample" : "v1");
    assert.equal(details.filesVersion, order.files_version);
    assert.deepEqual(details.files.map(file => file.id), sample ? ["sample"] : ["prints", "sizes", "printing"]);
    assert.equal(await (await getFile(f, order, token, sample ? "sample" : "prints")).text(),
      sample ? "A Bloom Whispers delivery test." : "historical master");
    if (!sample) assert.equal(await (await getFile(f, order, token, "sizes")).text(), "historical size guide");
    assert.equal((await getFile(f, order, token, "prints-2x3")).status, 404);
  }
});

test("public checkout selects sample files unless its flag is exactly the string false", async t => {
  const f = setup(t);
  addVersionTwoFiles(f.files);
  for (const value of [undefined, "", "FALSE", false]) {
    f.env.BLOOM_SHOP_SAMPLE_FILES = value;
    const available = await availability(new Request(ORIGIN + "/api/shop/availability"), f.env);
    assert.equal((await available.json()).sampleFiles, true);
    const { order } = await start(f, { filesVersion: "v2", sampleFiles: false });
    assert.equal(order.sample_files, 1);
    assert.equal(order.files_version, "sample");
  }
});

test("new full orders pin six size ZIPs, two guides and their private download metadata", async t => {
  const f = setup(t, { BLOOM_SHOP_SAMPLE_FILES: "false" });
  addVersionTwoFiles(f.files);
  const { order, token } = await start(f);
  assert.equal(order.files_version, "v2");
  assert.equal(order.sample_files, 0);
  assert.equal((await getFile(f, order, token, "prints-2x3")).status, 403);
  f.env.BLOOM_SHOP_SAMPLE_FILES = "true";
  assert.equal((await webhook(await eventRequest(f.env), f.env)).status, 200);
  const receipt = await orderDetails(post("order", {}, token), f.env);
  const data = await receipt.json();
  assert.equal(data.filesVersion, "v2");
  assert.equal(data.sampleFiles, false);
  assert.deepEqual(data.files.map(file => file.id), versionTwoFiles.map(file => file.id));
  assert.equal(JSON.stringify(data.files).includes("BW-030/v2/"), false);
  const cookie = receipt.headers.get("set-cookie").split(";")[0];
  for (const [index, expected] of versionTwoFiles.entries()) {
    const file = data.files[index];
    assert.equal(file.bytes, expected.bytes);
    assert.equal(file.kind, expected.kind);
    assert.ok(file.label);
    if (expected.kind === "prints") {
      assert.equal(file.ratio, expected.ratio);
      assert.equal(file.frameSizes, expected.frameSizes);
    }
    const response = await download(new Request(new URL(file.url, ORIGIN), { headers: { cookie } }), f.env);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /private, no-store/);
    assert.equal(response.headers.get("content-length"), String(expected.bytes));
    assert.equal(await response.text(), expected.key);
  }
  assert.equal((await getFile(f, order, token, "prints")).status, 404);
  assert.equal((await getFile(f, order, token, "sample")).status, 404);
  const first = versionTwoFiles[0];
  f.files.set(first.key, { size: first.bytes - 1, body: "incomplete" });
  assert.equal((await getFile(f, order, token, first.id)).status, 503);
  f.env.BLOOM_SHOP_SAMPLE_FILES = "false";
  assert.equal((await checkout(post("checkout", { productId: "BW-030" }), f.env)).status, 503);
});

test("a private D1 grant changes one test order while other sample orders retain sample-only access", async t => {
  const f = setup(t);
  addVersionTwoFiles(f.files);
  const buyer = await start(f);
  await webhook(await eventRequest(f.env), f.env);
  const owner = await start(f);
  await f.env.BLOOM_SHOP_DB.prepare("UPDATE shop_orders SET files_version='v2' WHERE id=?1").bind(owner.order.id).run();
  assert.equal((await getFile(f, owner.order, owner.token, "prints-iso")).status, 403);
  const event = await eventRequest(f.env, "checkout.session.completed", { id: f.session.id });
  assert.equal((await webhook(event, f.env)).status, 200);
  const ownerData = await (await orderDetails(post("order", {}, owner.token), f.env)).json();
  assert.equal(ownerData.filesVersion, "v2");
  assert.equal(ownerData.sampleFiles, false);
  assert.equal(ownerData.files.length, 8);
  assert.equal((await getOrder(f.env, owner.order.id)).sample_files, 1);
  assert.equal((await getFile(f, owner.order, owner.token, "prints-iso")).status, 200);
  const buyerData = await (await orderDetails(post("order", {}, buyer.token), f.env)).json();
  assert.equal(buyerData.filesVersion, "sample");
  assert.deepEqual(buyerData.files.map(file => file.id), ["sample"]);
  assert.equal((await getFile(f, buyer.order, buyer.token, "prints-iso")).status, 404);
  assert.equal((await getFile(f, owner.order, buyer.token, "prints-iso")).status, 401);
  const ownerEmail = f.calls.filter(call => call.url === "https://api.resend.com/emails").at(-1);
  assert.doesNotMatch(JSON.parse(ownerEmail.options.body).text, /your sample delivery file/i);
});

test("both products charge their catalog amounts and only deliver the purchased sample", async t => {
  const f = setup(t, { BLOOM_SHOP_GA_MEASUREMENT_ID: "G-EXAMPLE", BLOOM_SHOP_GA_API_SECRET: "secret",
    BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID: "123", BLOOM_SHOP_PINTEREST_TOKEN: "secret" });
  const bundle = await start(f);
  await webhook(await eventRequest(f.env), f.env);
  const lily = await start(f, { productId: "BW-034", amount: 1, currency: "usd", measurementConsent: true });
  const form = f.calls.filter(c => c.url.endsWith("/checkout/sessions")).at(-1).options.body;
  assert.equal(form.get("line_items[0][price_data][product_data][name]"), "Spider Lily Landscape Japandi");
  assert.equal(form.get("line_items[0][price_data][unit_amount]"), "549");
  assert.equal(form.get("line_items[0][price_data][currency]"), "cad");
  assert.equal(new URL(form.get("cancel_url")).pathname, "/shop/spider-lily-landscape-japandi/");
  assert.equal(lily.order.stripe_price_id, "price_Inline2");
  assert.equal(bundle.order.stripe_price_id, "price_BW030");
  assert.equal((await webhook(await eventRequest(f.env, "checkout.session.completed", { id: f.session.id }), f.env)).status, 200);
  for (const [purchase, sample, other, amount, title] of [
    [bundle, "sample", "spider-lily-sample", 1499, "Dopamine Decor Gallery Wall — Set of 21"],
    [lily, "spider-lily-sample", "sample", 549, "Spider Lily Landscape Japandi"],
  ]) {
    const { order, token } = purchase;
    const receipt = await (await orderDetails(post("order", {}, token), f.env)).json();
    assert.equal(receipt.productId, order.product_id);
    assert.equal(receipt.status, "paid"); assert.equal(receipt.sampleFiles, true);
    assert.equal(receipt.title, title); assert.equal(receipt.amount, amount);
    assert.deepEqual(receipt.files.map(f => f.id), [sample]);
    const email = f.calls.filter(c => c.url.includes("resend.com")).map(c => JSON.parse(c.options.body))
      .find(email => email.text.includes(token));
    assert.ok(email.subject.includes(title)); assert.ok(email.text.includes(title));
    const file = await getFile(f, order, token, sample);
    assert.equal(file.status, 200);
    assert.equal(await file.text(), purchase === lily ? spiderSample : "A Bloom Whispers delivery test.");
    assert.equal((await getFile(f, order, token, other)).status, 404);
  }
  assert.equal((await getFile(f, lily.order, bundle.token, "spider-lily-sample")).status, 401);
  const google = JSON.parse(f.calls.find(c => c.url.includes("google-analytics")).options.body);
  assert.match(google.client_id, /^[1-9]\d*\.[1-9]\d*$/);
  const recoveredOrderHex = google.client_id.split(".").map(part => BigInt(part).toString(16).padStart(16, "0")).join("");
  assert.equal(recoveredOrderHex, lily.order.id.replaceAll("-", ""));
  assert.equal(google.events[0].params.items[0].item_id, "BW-034");
  const pin = JSON.parse(f.calls.find(c => c.url.includes("api.pinterest.com")).options.body);
  assert.equal(pin.data[0].event_source_url, ORIGIN + "/shop/spider-lily-landscape-japandi/");
  assert.deepEqual(pin.data[0].custom_data.content_ids, ["BW-034"]);
});

test("availability distinguishes staged samples, missing product files and unknown products", async t => {
  const f = setup(t);
  const lookup = id => availability(new Request(`${ORIGIN}/api/shop/availability?productId=${id}`), f.env);
  assert.equal((await (await lookup("BW-034")).json()).productId, "BW-034");
  assert.equal((await lookup("UNKNOWN")).status, 400);
  f.files.delete("BW-034/sample/spider-lily-test.txt");
  assert.equal((await lookup("BW-034")).status, 503);
  assert.equal((await lookup("BW-030")).status, 200);
  f.files.set("BW-034/sample/spider-lily-test.txt", spiderSample);
  f.env.BLOOM_SHOP_SAMPLE_FILES = "false";
  addVersionTwoFiles(f.files);
  assert.equal((await lookup("BW-034")).status, 503);
  assert.equal((await checkout(post("checkout", { productId: "BW-034" }), f.env)).status, 503);
  assert.equal((await lookup("BW-030")).status, 200);
  assert.equal(f.calls.length, 0);
});

test("a full Spider Lily purchase grants only its three verified files and preserves bundle access", async t => {
  const f = setup(t, { BLOOM_SHOP_SAMPLE_FILES: "false" });
  addVersionTwoFiles(f.files);
  const expected = [
    ["bw034-part-1", "BW-WHITESPIDERLILYJPG1.zip", 17453160, "2:3, 4:5 and ISO A-series (ZIP)", "9db469831e8c3ded8b1a618892d0c072"],
    ["bw034-part-2", "BW-WHITESPIDERLILYJPG2.zip", 17226959, "3:4, 5:7 and 11:14 (ZIP)", "922dec461324ed1b0762f647f4407f8f"],
    ["bw034-printing-guide", "white-spider-lily-printing-guide.pdf", 51292, "Printing guide (PDF)", "90f2967bbbb9017354214972884656b5"],
  ];
  for (const [id, name, size, , etag] of expected) {
    const version = id === "bw034-printing-guide" ? "v2" : "v1";
    f.files.set(`BW-034/${version}/${name}`, { size, body: name, etag });
  }
  const bundle = await start(f);
  await webhook(await eventRequest(f.env), f.env);
  const lily = await start(f, { productId: "BW-034" });
  assert.equal(lily.order.files_version, "v2");
  await webhook(await eventRequest(f.env, "checkout.session.completed", { id: f.session.id }), f.env);
  const receipt = await (await orderDetails(post("order", {}, lily.token), f.env)).json();
  assert.equal(receipt.sampleFiles, false);
  assert.deepEqual(receipt.files.map(file => [file.id, file.bytes, file.label]),
    expected.map(([id, , bytes, label]) => [id, bytes, label]));
  for (const [id, name, size] of expected) {
    const file = await getFile(f, lily.order, lily.token, id);
    assert.equal(file.status, 200);
    assert.equal(file.headers.get("content-length"), String(size));
    assert.equal(await file.text(), name);
    assert.equal((await getFile(f, bundle.order, bundle.token, id)).status, 404);
  }
  for (const wrong of ["bw034-thank-you", "spider-lily-sample", "sample", "prints", "printing", "prints-2x3"])
    assert.equal((await getFile(f, lily.order, lily.token, wrong)).status, 404);
  assert.equal((await getFile(f, bundle.order, bundle.token, "prints-2x3")).status, 200);

  // Recreate a receipt pinned before the direct-shop guide was introduced.
  f.env.BLOOM_SHOP_SAMPLE_FILES = "true";
  const historical = await start(f, { productId: "BW-034" });
  await f.env.BLOOM_SHOP_DB.prepare("UPDATE shop_orders SET files_version='v1' WHERE id=?1").bind(historical.order.id).run();
  f.files.set("BW-034/v1/BW-WHITESPIDERLILY_THANKYOU.jpg", {
    size: 2672023, etag: "799c8e25dbfa1a8570e30d0d0efef0bf", body: "original JPEG guide",
  });
  await webhook(await eventRequest(f.env, "checkout.session.completed", { id: f.session.id }), f.env);
  const original = await (await orderDetails(post("order", {}, historical.token), f.env)).json();
  assert.deepEqual(original.files.map(file => file.id), ["bw034-part-1", "bw034-part-2", "bw034-thank-you"]);
  assert.equal(await (await getFile(f, historical.order, historical.token, "bw034-thank-you")).text(), "original JPEG guide");
  assert.equal((await getFile(f, historical.order, historical.token, "bw034-printing-guide")).status, 404);
  f.env.BLOOM_SHOP_SAMPLE_FILES = "false";
  const guideKey = "BW-034/v2/" + expected[2][1];
  const currentGuide = f.files.get(guideKey);
  f.files.delete(guideKey);
  const availabilityUrl = ORIGIN + "/api/shop/availability?productId=BW-034";
  assert.equal((await availability(new Request(availabilityUrl), f.env)).status, 503);
  assert.equal((await getFile(f, historical.order, historical.token, "bw034-thank-you")).status, 200);
  f.files.set(guideKey, currentGuide);

  const key = "BW-034/v1/" + expected[0][1];
  f.files.set(key, { size: expected[0][2] - 1, body: "incomplete" });
  assert.equal((await availability(new Request(availabilityUrl), f.env)).status, 503);
  assert.equal((await checkout(post("checkout", { productId: "BW-034" }), f.env)).status, 503);
  assert.equal((await getFile(f, lily.order, lily.token, "bw034-part-1")).status, 503);
  f.files.set(key, { size: expected[0][2], body: "wrong bytes", etag: "0".repeat(32) });
  assert.equal((await checkout(post("checkout", { productId: "BW-034" }), f.env)).status, 503);
  assert.equal((await getFile(f, lily.order, lily.token, "bw034-part-1")).status, 503);
  f.env.BLOOM_SHOP_SAMPLE_FILES = "true";
  assert.equal((await availability(new Request(availabilityUrl), f.env)).status, 200);
});

test("an inline price must match the selected product and remain pinned for settlement", async t => {
  const f = setup(t);
  f.changePrice({ product: { metadata: { bloom_product_id: "BW-030" } } });
  assert.equal((await checkout(post("checkout", { productId: "BW-034" }), f.env)).status, 503);
  f.changePrice({ unit_amount: 1 });
  assert.equal((await checkout(post("checkout", { productId: "BW-034" }), f.env)).status, 503);
  f.changePrice({});
  f.omitExpandedLine();
  const { order } = await start(f, { productId: "BW-034" });
  assert.ok(f.calls.some(c => c.url.includes(`${f.session.id}/line_items?`)));
  f.changeSession({ line_items: { data: [{ quantity: 1, price: { id: "price_BW030" } }] } });
  assert.equal((await webhook(await eventRequest(f.env, "checkout.session.completed", { id: f.session.id }), f.env)).status, 400);
  assert.equal((await getOrder(f.env, order.id)).status, "pending");
  assert.equal(f.calls.some(c => c.url.includes("resend.com")), false);
});

test("checkout throttling stops repeated attempts before additional provider requests", async t => {
  const f = setup(t); f.changePrice({ unit_amount: 100 });
  for (let attempt = 0; attempt < 6; attempt++)
    assert.equal((await checkout(post("checkout", { productId: "BW-030" }), f.env)).status, 503);
  const calls = f.calls.length;
  assert.equal((await checkout(post("checkout", { productId: "BW-030" }), f.env)).status, 429);
  assert.equal(f.calls.length, calls);
});

test("a matching price is required for each individually released print and unselected Poppies stays closed", async t => {
  const f = liveFixture(t, {
    BLOOM_SHOP_RELEASE_PRODUCTS: "BW-034,BW-036",
    BLOOM_SHOP_STRIPE_PRICE_BW034: "price_BW034", BLOOM_SHOP_STRIPE_PRICE_BW036: "price_BW036",
  });
  for (const [productId, version] of [["BW-034", "v2"], ["BW-036", "v1"]]) {
    for (const file of filesFor(productId, version)) f.files.set(file.key, { body: file.key, size: file.bytes, etag: file.md5 });
    const { order } = await start(f, { productId });
    assert.equal(order.amount_subtotal, 449);
    assert.equal(order.files_version, version);
    assert.equal(order.product_id, productId);
  }
  f.env.BLOOM_SHOP_STRIPE_PRICE_BW036 = "price_BW034";
  const purchase = id => checkout(post("checkout", { productId: id }, undefined, LIVE_ORIGIN), f.env);
  assert.equal((await purchase("BW-036")).status, 503);
  assert.equal((await purchase("BW-013")).status, 400);
  f.env.BLOOM_SHOP_RELEASE_PRODUCTS = "BW-013";
  const poppies = filesFor("BW-013", "v1");
  assert.deepEqual(poppies.map(file => file.name), ["MoodyPoppiesPrint.zip", "Moody-Poppies-Printing-Guide.pdf"]);
  for (const file of poppies) f.files.set(file.key, { body: file.key, size: file.bytes, etag: file.md5 });
  const ready = await availability(new Request(LIVE_ORIGIN + "/api/shop/availability?productId=BW-013"), f.env);
  assert.equal(ready.status, 200);
  f.env.BLOOM_SHOP_RELEASE_PRODUCTS = "";
  assert.equal((await purchase("BW-034")).status, 400);
});

test("one consented USD order stays one purchase per platform across duplicate signed events and receipt visits", async t => {
  const f = liveFixture(t, { BLOOM_SHOP_AUTOMATIC_TAX: "true" });
  const { order, token } = await start(f, { measurementConsent: true, measurementVersion: "shop-google-pinterest-v2",
    attribution: { utm_source: "pinterest", utm_medium: "paid_social", utm_campaign: "prints", epik: "example-pin", ga_client_id: "123.456", ga_session_id: "1580777777", access: "private" } });
  assert.deepEqual(JSON.parse(order.attribution_json).epik, "example-pin");
  const form = f.calls.find(c => c.url.endsWith("/checkout/sessions")).options.body;
  const cancel = new URL(form.get("cancel_url")); assert.equal(cancel.searchParams.get("utm_campaign"), "prints");
  assert.equal(cancel.searchParams.has("access"), false); assert.equal(cancel.searchParams.has("ga_client_id"), false);
  f.changeSession({ amount_total: 1499, total_details: { amount_tax: 207 } });
  for (let i=0; i<2; i++) {
    const res = await webhook(await livePayment(f), f.env); assert.equal(res.status, 200, await res.text());
    assert.equal((await orderDetails(post("order", {}, token, LIVE_ORIGIN), f.env)).status, 200);
  }
  const ga = f.calls.filter(c => c.url.includes("google-analytics.com"));
  const pins = f.calls.filter(c => c.url.includes("api.pinterest.com"));
  assert.equal(ga.length, 1); assert.equal(pins.length, 1);
  assert.equal(new URL(pins[0].url).search, "");
  const g = JSON.parse(ga[0].options.body).events[0].params, p = JSON.parse(pins[0].options.body).data[0];
  assert.equal(g.transaction_id, order.id); assert.equal(p.event_id, order.id); assert.equal(p.custom_data.order_id, order.id);
  assert.equal(g.currency, "USD"); assert.equal(p.custom_data.currency, "USD");
  assert.equal(Math.round((g.value+g.tax)*100),1499); assert.equal(g.value,12.92); assert.equal(g.tax,2.07);
  assert.equal(p.custom_data.value,"14.99"); assert.equal(p.user_data.click_id,"example-pin");
  assert.equal(g.session_id,1580777777); assert.equal(g.source,"pinterest"); assert.equal(g.campaign,"prints");
  assert(!pins[0].options.body.includes("buyer@example.com")); assert(!pins[0].options.body.includes(token));
});

test("isolated vendor purchase verification", { skip: !process.env.BW_VENDOR_CHECK }, async t => {
  const { makeVerifier } = await import("../scripts/shop-vendor-check.mjs");
  const v = makeVerifier(process.env, globalThis.fetch.bind(globalThis));
  const f = liveFixture(t, { BLOOM_SHOP_AUTOMATIC_TAX: "true" }, v.measure);
  t.mock.method(globalThis.crypto, "randomUUID", () => v.orderId);
  const { order } = await start(f, { measurementVersion:"shop-cookies-v3",
    attribution:{ utm_source:"release_qa", utm_medium:"test", utm_campaign:"shop_verification", ga_client_id:v.clientId, ga_session_id:String(Math.floor(Date.now()/1000)) } }, "bw_cookie_choices=v3.11."+Math.floor(Date.now()/1000));
  f.changeSession({ amount_total:1499, total_details:{amount_tax:0} });
  for (let i=0; i<2; i++) {
    const r = await webhook(await livePayment(f), f.env);
    assert.equal(r.status, 200, "Test provider rejected the synthetic order. Review the safe diagnostics.");
  }
  assert.equal(order.id,v.orderId); v.verify();
});

const cartIds = ["BW-013", "BW-035"];
for (const ids of [cartIds.slice(0,1),cartIds]) test("cart charges and delivers exactly once for "+ids.join(" + "),async t=>{
  const f=setup(t,{BLOOM_SHOP_CART_ENABLED:"true",BLOOM_SHOP_RELEASE_PRODUCTS:cartIds.join(","),BLOOM_SHOP_SAMPLE_FILES:"false",BLOOM_SHOP_GA_MEASUREMENT_ID:"G-test",BLOOM_SHOP_GA_API_SECRET:"qa",BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID:"123",BLOOM_SHOP_PINTEREST_TOKEN:"qa"});
  for (const id of cartIds) for(const file of filesFor(id,"v1")){
    const root=id==="BW-013"?process.env.BLOOM_CART_POPPIES_FILES:process.env.BLOOM_CART_HELLEBORE_FILES;
    const bytes=root?readFileSync(join(root,file.name)):Buffer.from(file.name);
    if(root){assert.equal(bytes.length,file.bytes);assert.equal(createHash("md5").update(bytes).digest("hex"),file.md5);}
    f.files.set(file.key,{body:bytes,size:file.bytes,etag:file.md5});
  }
  const priorFetch=globalThis.fetch;let session,created=0;
  t.mock.method(globalThis,"fetch",async(url,options={})=>{
    const path=new URL(url).pathname;
    if(path==="/v1/checkout/sessions"&&options.method==="POST"){
      created++;const form=options.body, data=ids.map((id,i)=>{
        const k="line_items["+i+"]", amount=Number(form.get(k+"[price_data][unit_amount]"));
        assert.equal(form.get(k+"[price_data][product_data][metadata][bloom_product_id]"),id);
        assert.equal(form.get(k+"[price_data][currency]"),"usd");assert.equal(form.get(k+"[price_data][tax_behavior]"),"inclusive");
        assert.equal(form.get(k+"[quantity]"),"1");assert.equal(amount,id==="BW-013"?489:449);
        return {quantity:1,amount_tax:0,price:{id:"price_cart"+i,type:"one_time",currency:"usd",unit_amount:amount,tax_behavior:"inclusive",livemode:false,product:{metadata:{bloom_product_id:id}}}};
      });assert.equal(form.has("line_items["+ids.length+"][quantity]"),false);
      const amount=data.reduce((n,l)=>n+l.price.unit_amount,0);
      session={id:"cs_test_cart",livemode:false,mode:"payment",payment_status:"paid",currency:"usd",amount_subtotal:amount,amount_total:amount,total_details:{amount_tax:0},client_reference_id:form.get("client_reference_id"),metadata:{bloom_order_id:form.get("metadata[bloom_order_id]"),bloom_product_id:form.get("metadata[bloom_product_id]")},payment_intent:"pi_cart",customer_details:{email:"qa@example.com"},line_items:{data,has_more:false}};
      return Response.json({...session,url:"https://checkout.stripe.com/c/pay/cs_test_cart"});
    }
    if(path.endsWith("cs_test_cart/line_items"))return Response.json(session.line_items);
    if(path.endsWith("/cs_test_cart"))return Response.json(session);
    return priorFetch(url,options);
  });
  const res=await checkout(post("checkout",{productIds:ids,amount:1,measurementConsent:true,measurementVersion:"shop-google-pinterest-v2",attribution:{utm_source:"cart-qa"}}),f.env);
  assert.equal(res.status,200);const started=await res.json(), order=await getOrder(f.env,started.orderId), token=await orderToken(order,f.env.BLOOM_SHOP_ACCESS_SECRET);
  assert.equal((await (await orderDetails(post("order",{},token),f.env)).json()).items.length,0);
  const saved=structuredClone(session.line_items);
  session.line_items.data[0].quantity=2;assert.equal((await webhook(await eventRequest(f.env,"checkout.session.completed",{id:session.id}),f.env)).status,400);
  session.line_items=saved;
  for(let replay=0;replay<2;replay++)assert.equal((await webhook(await eventRequest(f.env,"checkout.session.completed",{id:session.id}),f.env)).status,200);
  assert.equal(created,1);
  const mails=f.calls.filter(c=>c.url.includes("resend.com"));assert.equal(mails.length,1);
  const mail=JSON.parse(mails[0].options.body);const access=new URL(mail.text.match(/https:\/\/[^\s]+/)[0]).hash.slice(8);
  const receipt=await(await orderDetails(post("order",{},access),f.env)).json();assert.equal(receipt.status,"paid");
  assert.equal(receipt.emailSent,true);assert.equal(receipt.amount,ids.length===1?489:938);assert.deepEqual(receipt.items.map(i=>i.id),ids);
  for(const item of receipt.items){assert.ok(mail.text.includes(item.title));const files=filesFor(item.id,"v1");assert.equal(item.files.length,files.length);
    for(const [i,file] of item.files.entries()){const result=await download(new Request(ORIGIN+file.url,{headers:{authorization:"Bearer "+access}}),f.env);assert.equal(result.status,200);
      assert.deepEqual(Buffer.from(await result.arrayBuffer()),f.files.get(files[i].key).body);}
  }
  const denied=new URL(ORIGIN+receipt.items[0].files[0].url);denied.searchParams.set("product","BW-034");
  assert.equal((await download(new Request(denied,{headers:{authorization:"Bearer "+access}}),f.env)).status,404);
  const ga=f.calls.filter(c=>c.url.includes("google-analytics.com")), pin=f.calls.filter(c=>c.url.includes("api.pinterest.com"));
  assert.equal(ga.length,1);assert.equal(pin.length,1);const event=JSON.parse(ga[0].options.body).events[0].params, pinterest=JSON.parse(pin[0].options.body).data[0];
  assert.equal(event.transaction_id,order.id);assert.equal(event.value,receipt.amount/100);assert.deepEqual(event.items.map(i=>i.item_id),ids);
  assert.equal(pinterest.event_id,order.id);assert.deepEqual(pinterest.custom_data.content_ids,ids);assert.equal(pinterest.custom_data.value,(receipt.amount/100).toFixed(2));
});
test("cart is opt-in and rejects duplicate or unknown product IDs",async t=>{
  const f=setup(t);assert.equal((await checkout(post("checkout",{productIds:cartIds}),f.env)).status,403);
  f.env.BLOOM_SHOP_CART_ENABLED="true";for(const productIds of [[],["BW-013","BW-013"],["unknown"],Array(31).fill("BW-013")])
    assert.equal((await checkout(post("checkout",{productIds}),f.env)).status,400);
});

for (const [label,bits,gpc,google,pinterest] of [
  ["both","11",false,1,1], ["analytics only","10",false,1,0], ["advertising only","01",false,0,1],
  ["essential only","00",false,0,0], ["no cookie",null,false,0,0], ["expired","expired",false,0,0],
  ["malformed","invalid",false,0,0], ["Global Privacy Control","11",true,1,0]
]) test("site cookie on paid order: "+label, async t=>{
  const f=liveFixture(t,{BLOOM_SHOP_AUTOMATIC_TAX:"true"});
  const req=post("checkout",{productId:"BW-030",measurementVersion:"shop-cookies-v3",measurementConsent:true,
    attribution:{utm_source:"pinterest",epik:"test-pin",ga_client_id:"123.456",access:"private"}},undefined,LIVE_ORIGIN);
  const now=Math.floor(Date.now()/1000);
  if(bits) req.headers.set("Cookie","bw_cookie_choices="+(bits==="expired"?"v3.11."+ (now-181*86400):"v3."+bits+"."+now));
  if(gpc) req.headers.set("Sec-GPC","1");
  const res=await checkout(req,f.env);assert.equal(res.status,200,await res.clone().text());
  const orderId=f.session.metadata.bloom_order_id, order=await getOrder(f.env,orderId), a=JSON.parse(order.attribution_json);
  assert.equal(a.epik,pinterest?"test-pin":undefined);assert.equal(a.ga_client_id,google?"123.456":undefined);assert.equal(a.access,undefined);
  f.changeSession({amount_total:1499,total_details:{amount_tax:207}});
  for(let n=0;n<2;n++) assert.equal((await webhook(await livePayment(f),f.env)).status,200);
  const ga=f.calls.filter(c=>c.url.includes("google-analytics.com")),pin=f.calls.filter(c=>c.url.includes("api.pinterest.com"));
  assert.equal(f.calls.filter(c=>c.url.includes("resend.com")).length,1);
  assert.equal(ga.length,google);assert.equal(pin.length,pinterest);
  if(google){const e=JSON.parse(ga[0].options.body).events[0].params;assert.equal(e.transaction_id,orderId);assert.equal(e.currency,"USD");assert.equal(e.value,12.92);assert.equal(e.tax,2.07);}
  if(pinterest){const e=JSON.parse(pin[0].options.body).data[0];assert.equal(e.event_id,orderId);assert.equal(e.custom_data.value,"14.99");assert.equal(e.custom_data.currency,"USD");}
});

const regionalNotice="pin-paid-us-20261210";
function regionalCheckoutRequest({country="US",state="CO",extraCookie="",gpc=false,notice=true,marker=true,source={epik:"qa-pin"},disabled=false}={}){
  const req=post("checkout",{productId:"BW-030",measurementVersion:"shop-cookies-v3",...(notice?{pinterestNotice:regionalNotice}:{}),pinterestDisabled:disabled,attribution:source},undefined,LIVE_ORIGIN);
  Object.defineProperty(req,"cf",{value:{country,regionCode:state}});
  req.headers.set("Cookie",[marker?"bw_pin_notice="+regionalNotice:"",extraCookie].filter(Boolean).join("; "));
  if(gpc)req.headers.set("Sec-GPC","1");
  return req;
}
for(const [label,opt,bill,shouldSend] of [
  ["ignored in Colorado",{},{country:"US",state:"CO"},true],
  ["paid UTM without click ID",{source:{utm_source:"pinterest",utm_medium:"paid_social"}},{country:"US",state:"VA"},true],
  ["essential only",{extraCookie:"bw_cookie_choices=v3.00."+Math.floor(Date.now()/1000)},{country:"US",state:"CO"},false],
  ["persistent refusal",{extraCookie:"bw_pin_off=1"},{country:"US",state:"CO"},false],
  ["analytics only",{extraCookie:"bw_cookie_choices=v3.10."+Math.floor(Date.now()/1000)},{country:"US",state:"CO"},false],
  ["ignored in UK",{country:"GB",state:"ENG"},{country:"GB",state:"ENG"},false],
  ["missing region",{country:"US",state:""},{country:"US",state:"CO"},false],
  ["GPC header",{gpc:true},{country:"US",state:"CO"},false],
  ["browser opt-out",{disabled:true},{country:"US",state:"CO"},false],
  ["old banner",{notice:false},{country:"US",state:"CO"},false],
  ["blocked cookies",{marker:false},{country:"US",state:"CO"},false],
  ["no ad referral",{source:{utm_source:"pinterest",utm_medium:"organic"}},{country:"US",state:"CO"},false],
  ["billing in Canada",{},{country:"CA",state:"ON"},false],
  ["billing region unknown",{},{country:"US"},false],
])test("regional Pinterest paid event: "+label,async t=>{
  const f=liveFixture(t);
  const req=regionalCheckoutRequest(opt);req.headers.set("CF-IPCountry","US");req.headers.set("X-Region","CO");
  const res=await checkout(req,f.env);assert.equal(res.status,200,await res.clone().text());
  f.changeSession({customer_details:{email:"buyer@example.com",address:bill},total_details:{amount_tax:0}});
  for(let n=0;n<2;n++)assert.equal((await webhook(await livePayment(f),f.env)).status,200);
  const pin=f.calls.filter(c=>c.url.includes("api.pinterest.com")),ga=f.calls.filter(c=>c.url.includes("google-analytics.com"));
  assert.equal(pin.length,Number(shouldSend));assert.equal(ga.length,label==="analytics only"?1:0);
  assert.equal(f.calls.filter(c=>c.url.includes("resend.com")).length,1);
  if(shouldSend){const e=JSON.parse(pin[0].options.body).data[0];assert.equal(e.custom_data.value,"14.99");assert.equal(e.custom_data.currency,"USD");assert.equal(e.event_source_url,LIVE_ORIGIN+"/shop/");assert.equal(e.custom_data.content_ids,undefined);assert.equal(e.user_data.em[0].length,64);assert(!pin[0].options.body.includes("buyer@example.com"));}
});
test("revoking a started order suppresses an unsent Pinterest delivery",async t=>{
  const {pinterestPolicy}=await import("../server/shop/regional-pinterest.mjs");
  const f=liveFixture(t), req=regionalCheckoutRequest(),res=await checkout(req,f.env);
  assert.equal(res.status,200);const handle=res.headers.get("set-cookie").split(";")[0];
  const revoke=post("pinterest-region",{},undefined,LIVE_ORIGIN);revoke.headers.set("cookie",handle+"; bw_pin_off=1");
  assert.equal((await pinterestPolicy(revoke,f.env)).status,200);
  f.changeSession({customer_details:{email:"buyer@example.com",address:{country:"US",state:"CO"}}});
  assert.equal((await webhook(await livePayment(f),f.env)).status,200);
  assert.equal(f.calls.filter(c=>c.url.includes("api.pinterest.com")).length,0);
  assert.equal(f.calls.filter(c=>c.url.includes("resend.com")).length,1);
});
test("public region response uses trusted edge data only, including GPC and fallback",async()=>{
  const {pinterestPolicy}=await import("../server/shop/regional-pinterest.mjs");
  for(const [cf,signal,expected] of [[{country:"US",regionCode:"TX"},false,"opt-out"],[{country:"US",regionCode:"TX"},true,"opt-in"],[null,false,"opt-in"],[{country:"MX",regionCode:"YUC"},false,"opt-in"],[{country:"US",regionCode:"ZZ"},false,"opt-in"]]){
    const req=new Request(LIVE_ORIGIN+"/api/shop/pinterest-region?state=TX",{headers:{"CF-IPCountry":"US","X-Region":"TX",...(signal?{"Sec-GPC":"1"}:{})}});
    Object.defineProperty(req,"cf",{value:cf}); const res=await pinterestPolicy(req,{});
    assert.match(res.headers.get("cache-control"),/no-store/);assert.equal((await res.json()).mode,expected);
  }
});

test("isolated regional Pinterest vendor check",{skip:process.env.BW_REGIONAL_PIN_TEST!=="1"},async t=>{
  const real=globalThis.fetch.bind(globalThis),account=process.env.BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID,token=process.env.BLOOM_SHOP_PINTEREST_TOKEN;
  assert.match(account||"",/^\d+$/);assert.ok(token,"Pinterest test credentials not configured");
  let accepted=0,maySend=false;
  const f=liveFixture(t,{},async(target,options)=>{
    assert.ok(maySend,"Blocked purchase attempted a vendor request");
    assert.equal(target.hostname,"api.pinterest.com","Regional default must not contact GA");
    const e=JSON.parse(options.body).data[0];assert.equal(e.event_name,"checkout");assert.equal(e.custom_data.value,"14.99");assert.equal(e.custom_data.currency,"USD");
    assert.equal(e.user_data.em[0],createHash("sha256").update("bw-pinterest-qa@example.invalid").digest("hex"));
    assert.equal(e.user_data.click_id,"synthetic-qa-click");assert.equal(e.custom_data.content_ids,undefined);
    // Only this fixed, non-production Pinterest Test Events endpoint receives a synthetic event.
    const r=await real("https://api.pinterest.com/v5/ad_accounts/"+account+"/events?test=true",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:options.body,signal:AbortSignal.timeout(20000)});
    assert.equal(r.ok,true,"Pinterest Test Events returned HTTP "+r.status);
    const v=await r.json();assert.equal(v.num_events_received,1);assert.equal(v.num_events_processed,1);accepted++;
    return Response.json({num_events_received:1,num_events_processed:1});
  });
  // Denied first: if it wrongly tries to send anything, the test fails before making a network call.
  for(const [region,refused,expected] of [["GB",false,0],["US",true,0],["US",false,1]]){
    maySend=expected===1;
    const req=regionalCheckoutRequest({country:region,state:region==="US"?"TX":"ENG",extraCookie:refused?"bw_pin_off=1":"",source:{epik:"synthetic-qa-click"}});
    assert.equal((await checkout(req,f.env)).status,200);
    f.changeSession({customer_details:{email:"bw-pinterest-qa@example.invalid",address:{country:"US",state:"TX"}},total_details:{amount_tax:0}});
    for(let i=0;i<2;i++)assert.equal((await webhook(await livePayment(f),f.env)).status,200);
    assert.equal(accepted,expected);
  }
  if(process.env.CF_PAGES==="1" && process.env.BW_REGIONAL_PIN_PROOF==="1"){
    const dir=join(process.cwd(),"out",".well-known");
    mkdirSync(dir,{recursive:true});
    writeFileSync(join(dir,"bloom-pinterest-check.json"),JSON.stringify({revision:process.env.CF_PAGES_COMMIT_SHA,environment:"Pinterest Test Events only",tested_at:new Date().toISOString(),ignored_eligible_ad_purchase:accepted,essential_only:0,ignored_opt_in_region:0,duplicate_events:0,live_charges:0})+"\n");
  }
  console.log("Regional Pinterest Test Events: ignored US notice 1 processed; Essential only 0; ignored UK notice 0; duplicate payment callbacks 0 duplicates; no live conversion.");
});
