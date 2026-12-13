const encoder = new TextEncoder();
export class ShopError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), { status, headers: {
    "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store",
    "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", ...extraHeaders,
  } });
}

export async function guard(action) {
  try { return await action(); } catch (error) {
    // Do not log provider payloads, email addresses, bearer links or secret values.
    return json({ ok: false, message: error instanceof ShopError ? error.message : "We couldn't complete that request. Please try again." }, error instanceof ShopError ? error.status : 503);
  }
}

export function requireMethod(request, method) {
  if (request.method !== method) throw new ShopError(405, "Method not allowed.");
}

export function sessionMode(sessionId) {
  return typeof sessionId === "string" ? /^cs_(test|live)_[A-Za-z0-9]+$/.exec(sessionId)?.[1] : undefined;
}

export function orderMode(order) {
  // Historical pilot receipts predate the stored Stripe session ID.
  return order.stripe_session_id == null ? "test" : sessionMode(order.stripe_session_id);
}

export function config(env, request) {
  const live = env.BLOOM_SHOP_LIVE_ENABLED === "true";
  const pilot = env.BLOOM_SHOP_PILOT_ENABLED === "true";
  if (live === pilot) throw new ShopError(503, "The shop is getting ready. Please check back soon.");
  const mode = live ? "live" : "test";
  if (/^(?:sk|rk)_(test|live)_/.exec(env.STRIPE_SECRET_KEY || "")?.[1] !== mode || !env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_"))
    throw new ShopError(503, "Checkout is being prepared. Please try again later.");
  if (!env.BLOOM_SHOP_DB || !env.BLOOM_SHOP_FILES || (env.BLOOM_SHOP_ACCESS_SECRET || "").length < 32)
    throw new ShopError(503, "Checkout is being prepared. Please try again later.");
  let origin;
  try {
    const url = new URL(env.BLOOM_SHOP_ORIGIN);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error();
    origin = url.origin;
  } catch { throw new ShopError(503, "Checkout is being prepared. Please try again later."); }
  if (live && (origin !== "https://bloomwhispers.com" || new URL(request.url).origin !== origin))
    throw new ShopError(503, "Checkout is available on the Bloom Whispers website.");
  return { origin, mode };
}

export function requireOrigin(request, origin) {
  if (request.headers.get("origin") !== origin || new URL(request.url).origin !== origin)
    throw new ShopError(403, "Please start this request from the Bloom Whispers shop.");
}

export async function limitedText(request, limit = 4096) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = []; let length = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) { await reader.cancel(); throw new ShopError(413, "Request too large."); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return new TextDecoder().decode(bytes);
}

export async function readJson(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ShopError(415, "Please send JSON.");
  const text = await limitedText(request);
  try { const value = JSON.parse(text); if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(); return value; }
  catch { throw new ShopError(400, "Please check your request and try again."); }
}

export async function hmacKey(secret) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function base64url(bytes) { return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""); }
function decode64(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error();
  return Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
}

export async function orderToken(order, secret) {
  const payload = base64url(encoder.encode(JSON.stringify({ v: 1, scope: "order", id: order.id, exp: order.access_expires_at })));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(`bloom-order-v1.${payload}`));
  return `${payload}.${base64url(new Uint8Array(signature))}`;
}

export async function verifyToken(token, secret, now = Math.floor(Date.now() / 1000)) {
  try {
    if (!token || token.length > 1024) throw new Error();
    const parts = token.split("."); if (parts.length !== 2) throw new Error();
    if (!await crypto.subtle.verify("HMAC", await hmacKey(secret), decode64(parts[1]), encoder.encode(`bloom-order-v1.${parts[0]}`))) throw new Error();
    const claims = JSON.parse(new TextDecoder().decode(decode64(parts[0])));
    if (claims.v !== 1 || claims.scope !== "order" || !/^[0-9a-f-]{36}$/.test(claims.id) || !Number.isSafeInteger(claims.exp) || claims.exp <= now) throw new Error();
    return claims;
  } catch { throw new ShopError(401, "This download link has expired or is invalid. Please contact us for help."); }
}

export async function verifyStripe(raw, header, secret, now = Math.floor(Date.now() / 1000)) {
  const fields = (header || "").split(",").map(part => part.split("="));
  const timestamps = fields.filter(([key]) => key === "t");
  const timestamp = timestamps.length === 1 && /^\d+$/.test(timestamps[0][1]) ? Number(timestamps[0][1]) : NaN;
  if (!Number.isSafeInteger(timestamp) || Math.abs(now - timestamp) > 300) throw new ShopError(400, "Invalid payment notification.");
  const key = await hmacKey(secret);
  for (const [kind, value] of fields) {
    if (kind !== "v1" || !/^[a-f0-9]{64}$/i.test(value || "")) continue;
    const signature = Uint8Array.from(value.match(/../g), pair => parseInt(pair, 16));
    if (await crypto.subtle.verify("HMAC", key, signature, encoder.encode(`${timestamp}.${raw}`))) return;
  }
  throw new ShopError(400, "Invalid payment notification.");
}

export async function sha256(value) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))), byte => byte.toString(16).padStart(2, "0")).join("");
}
