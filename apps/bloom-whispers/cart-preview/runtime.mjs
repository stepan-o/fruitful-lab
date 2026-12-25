import * as handlers from "./server/shop/handlers.mjs";
import {sha256} from "./server/shop/security.mjs";
import {saleCandidates} from "./lib/shop/catalog.mjs";
const schema=["CREATE TABLE IF NOT EXISTS bwcartqa_orders (\n  id TEXT PRIMARY KEY,\n  product_id TEXT NOT NULL,\n  stripe_session_id TEXT UNIQUE,\n  payment_intent_id TEXT UNIQUE,\n  stripe_price_id TEXT NOT NULL,\n  status TEXT NOT NULL CHECK(status IN ('pending','paid','refunded','failed','expired')) DEFAULT 'pending',\n  amount_subtotal INTEGER NOT NULL,\n  amount_total INTEGER NOT NULL,\n  currency TEXT NOT NULL,\n  customer_email TEXT,\n  sample_files INTEGER NOT NULL DEFAULT 0,\n  attribution_json TEXT NOT NULL DEFAULT '{}',\n  created_at INTEGER NOT NULL,\n  paid_at INTEGER,\n  access_expires_at INTEGER NOT NULL, files_version TEXT, cart_json TEXT\n)", "CREATE TABLE IF NOT EXISTS bwcartqa_refunds (\n  payment_intent_id TEXT PRIMARY KEY,\n  amount_refunded INTEGER NOT NULL,\n  updated_at INTEGER NOT NULL\n)", "CREATE TABLE IF NOT EXISTS bwcartqa_deliveries (\n  order_id TEXT NOT NULL REFERENCES bwcartqa_orders(id),\n  kind TEXT NOT NULL CHECK(kind IN ('email','ga4','pinterest')),\n  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','cancelled')),\n  lease_until INTEGER NOT NULL DEFAULT 0,\n  attempts INTEGER NOT NULL DEFAULT 0,\n  sent_at INTEGER,\n  PRIMARY KEY(order_id, kind)\n)", "CREATE INDEX IF NOT EXISTS bwcartqa_deliveries_pending ON bwcartqa_deliveries(state, lease_until)", "CREATE TABLE IF NOT EXISTS bwcartqa_checkout_limits (\n  bucket TEXT PRIMARY KEY,\n  attempts INTEGER NOT NULL,\n  expires_at INTEGER NOT NULL\n)", "CREATE INDEX IF NOT EXISTS bwcartqa_checkout_limits_expiry ON bwcartqa_checkout_limits(expires_at)"];
const ownerHash="e7b7d6d9924bbb612772c6dad2bf36b340e1153df6ecfa0c41283e64991ff236";
export async function run(name,context) {
 const {env,request}=context;
 if(new URL(request.url).origin!=="https://bloom-whispers-shop-pilot.pages.dev" || env.BLOOM_SHOP_PILOT_ENABLED!=="true" || !/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY||"") || env.BLOOM_SHOP_LIVE_ENABLED==="true")return new Response("Preview only",{status:404});
 let email;
 if(name==="checkout"){
   if(request.method!=="POST" || await sha256(request.headers.get("x-bloom-preview")||"")!==ownerHash)return new Response("Private preview",{status:403});
   email=request.headers.get("x-bloom-preview-email");
   if(!email || email.length>250 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return new Response("A test inbox is required",{status:400});
   await env.BLOOM_SHOP_DB.batch(schema.map(sql=>env.BLOOM_SHOP_DB.prepare(sql)));
 }
 const db={prepare:sql=>env.BLOOM_SHOP_DB.prepare(sql.replace(/\bshop_(orders|refunds|deliveries|checkout_limits)\b/g,"bwcartqa_$1")),batch:statements=>env.BLOOM_SHOP_DB.batch(statements)};
 return handlers[name](request,{...env,BLOOM_SHOP_DB:db,BLOOM_SHOP_ORIGIN:"https://bloom-whispers-shop-pilot.pages.dev",BLOOM_SHOP_CART_ENABLED:"true",BLOOM_SHOP_RELEASE_PRODUCTS:saleCandidates.map(p=>p.id).join(","),BLOOM_SHOP_SAMPLE_FILES:"true",CART_QA_EMAIL:email});
}