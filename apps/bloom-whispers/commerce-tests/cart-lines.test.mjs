import test from "node:test";
import assert from "node:assert/strict";
import { addCartPrices, matchCartLines } from "../server/shop/cart.mjs";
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
