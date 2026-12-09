import { test } from "node:test";
import assert from "node:assert/strict";
import { approvedBatch } from "../lib/shop/approved-batch.mjs";
import { offeredLive } from "../lib/shop/catalog.mjs";
import { filesFor, requireProduct } from "../server/shop/catalog.mjs";
import { configuredPriceId } from "../server/shop/providers.mjs";
import { approvedBatchPrices } from "../server/shop/approved-batch-prices.mjs";
test("23 approved listings stay hidden until selected and resolve their own price and files", () => {
  const ids = new Set(), keys = new Set(), prices = new Set();
  for (const p of approvedBatch) {
    assert(!ids.has(p.id)); ids.add(p.id);
    assert.equal(offeredLive(p, ""), false); assert.equal(offeredLive(p, p.id), true);
    assert.throws(() => requireProduct(p.id, "live", ""));
    assert.throws(() => requireProduct(p.id, "test", p.id));
    assert.equal(requireProduct(p.id, "live", p.id).slug, p.slug);
    assert.equal(requireProduct(p.id).title, p.title);
    assert.equal(p.currency, "usd"); assert.equal(p.amount, p.livePrice.amount);
    assert.equal(configuredPriceId({},p,"live"),approvedBatchPrices[p.id]);
    assert(!prices.has(approvedBatchPrices[p.id])); prices.add(approvedBatchPrices[p.id]);
    for (const f of filesFor(p.id,"v1")) {
      assert(f.key.startsWith("bloom-catalog-23/"+p.id+"/v1/")); assert(!keys.has(f.key)); keys.add(f.key);
      assert(f.bytes > 0); assert.match(f.md5,/^[a-f0-9]{32}$/);
    }
  }
  assert.equal(ids.size,23); assert.equal(keys.size,58);
});
