import test from "node:test";
import assert from "node:assert/strict";
import { saleCandidates } from "../lib/shop/catalog.mjs";
import { unlistedProducts } from "../server/shop/unlisted-products.mjs";
import { configuredPriceId } from "../server/shop/providers.mjs";
import { requireProduct, filesFor } from "../server/shop/catalog.mjs";
test("the 23 unlisted checkouts require release selection, stay off the storefront and resolve 58 distinct private files", () => {
 const keys = new Set(), prices = new Set();
 assert.equal(unlistedProducts.size, 23);
 for (const [id, p] of unlistedProducts) {
   assert(!saleCandidates.some(other => other.id === id || other.slug === p.slug));
   assert.throws(() => requireProduct(id, "live", ""));
   assert.throws(() => requireProduct(id, "test", id));
   assert.equal(requireProduct(id, "live", id).checkoutOnly, true);
   assert.equal(requireProduct(id).title, p.title);
   assert.equal(p.currency, "usd");
   prices.add(configuredPriceId({}, p, "live"));
   for (const f of filesFor(id, "v1")) {
     assert(f.key.startsWith("bloom-catalog-23/"+id+"/v1/"));
     assert(!keys.has(f.key)); keys.add(f.key);
     assert(f.bytes > 0); assert.match(f.md5,/^[a-f0-9]{32}$/);
   }
 }
 assert.equal(keys.size, 58); assert.equal(prices.size, 23);
});
