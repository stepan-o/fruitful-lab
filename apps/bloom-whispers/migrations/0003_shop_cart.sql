-- Historical single-product orders retain NULL and their original download links.
ALTER TABLE shop_orders ADD COLUMN cart_json TEXT;
