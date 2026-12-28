-- Separate D1 database for the Bloom Whispers shop; all money is in minor units.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS shop_orders (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  stripe_session_id TEXT UNIQUE,
  payment_intent_id TEXT UNIQUE,
  stripe_price_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','paid','refunded','failed','expired')) DEFAULT 'pending',
  amount_subtotal INTEGER NOT NULL,
  amount_total INTEGER NOT NULL,
  currency TEXT NOT NULL,
  customer_email TEXT,
  sample_files INTEGER NOT NULL DEFAULT 0,
  attribution_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  access_expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS shop_refunds (
  payment_intent_id TEXT PRIMARY KEY,
  amount_refunded INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS shop_deliveries (
  order_id TEXT NOT NULL REFERENCES shop_orders(id),
  kind TEXT NOT NULL CHECK(kind IN ('email','ga4','pinterest')),
  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','cancelled')),
  lease_until INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_at INTEGER,
  PRIMARY KEY(order_id, kind)
);
CREATE INDEX IF NOT EXISTS shop_deliveries_pending ON shop_deliveries(state, lease_until);
CREATE TABLE IF NOT EXISTS shop_checkout_limits (
  bucket TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS shop_checkout_limits_expiry ON shop_checkout_limits(expires_at);
