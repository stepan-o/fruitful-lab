import test from "node:test";
import assert from "node:assert/strict";
import { addCartPrices, matchCartLines } from "../server/shop/cart.mjs";
import { stripe } from "../server/shop/providers.mjs";
import { saleCandidates, liveProduct } from "../lib/shop/catalog.mjs";
test("all 30 USD items make one tax-inclusive Stripe form and match a full page of line items in any order",()=>{
  const lines=saleCandidates.map(liveProduct).map(p=>({id:p.id,title:p.cardName,currency:p.currency,amount:p.amount,priceId:null}));
  assert.equal(lines.length,30);
  const form=new URLSearchParams();addCartPrices(form,lines);
  const items={has_more:false,data:lines.map((p,i)=>{
    assert.equal(form.get(`line_items[${i}][price_data][unit_amount]`),String(p.amount));
    assert.equal(form.get(`line_items[${i}][price_data][tax_behavior]`),"inclusive");
    assert.equal(form.get(`line_items[${i}][quantity]`),"1");
    return {quantity:1,price:{id:"price_"+i,type:"one_time",tax_behavior:"inclusive",livemode:false,unit_amount:p.amount,currency:"usd",product:{metadata:{bloom_product_id:p.id}}}};
  }).reverse()};assert.equal(matchCartLines(lines,items,"test"),true);
  assert.equal(matchCartLines(lines,{...items,has_more:true},"test"),false);
  assert.equal(matchCartLines(lines,{...items,data:[...items.data.slice(1),items.data[1]]},"test"),false);
  assert.equal(matchCartLines(lines,items,"live"),false);
});

test("only a Bloom Whispers cart session receives the shop branding and its request-specific Stripe version", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push({url, ...options});
    return Response.json({ok:true});
  });
  const env = {STRIPE_SECRET_KEY:"test-only"};
  const cart = new URLSearchParams();
  addCartPrices(cart, [{id:"BW-013", title:"Moody Poppies", amount:489}]);
  await stripe(env,"checkout/sessions",cart);
  assert.equal(cart.get("branding_settings[display_name]"), "Bloom Whispers");
  assert.equal(cart.get("branding_settings[logo][type]"), "url");
  assert.equal(cart.get("branding_settings[logo][url]"), "https://bloomwhispers.com/assets/bloom%20whispers%20assets%20logo.png");
  assert.equal(cart.get("branding_settings[button_color]"), "#203f35");
  assert.equal(cart.get("branding_settings[background_color]"), "#fffdf7");
  assert.equal(requests[0].headers["Stripe-Version"],"2025-09-30.clover");
  const directBuy = new URLSearchParams({mode:"payment"});
  await stripe(env, "checkout/sessions", directBuy);
  await stripe(env, "prices/price_example");
  assert.ok([...directBuy.keys()].every(k => !k.startsWith("branding_settings")));
  assert.deepEqual(requests.slice(1).map(r=>r.headers["Stripe-Version"]), ["2025-02-24.acacia","2025-02-24.acacia"]);
});
