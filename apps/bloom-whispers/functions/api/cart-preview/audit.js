import { sha256 } from "../../../cart-preview/server/shop/security.mjs";

// Owner QA on the test host. Only aggregate delivery status for a matching test order is returned.
export async function onRequest({request,env}) {
  const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private,no-store","X-Robots-Tag":"noindex"}});
  if(request.method!=="POST" || new URL(request.url).origin!=="https://bloom-whispers-shop-pilot.pages.dev"
    || env.BLOOM_SHOP_PILOT_ENABLED!=="true" || env.BLOOM_SHOP_LIVE_ENABLED==="true"
    || !/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY||"") || await sha256(request.headers.get("x-bloom-preview")||"")!=="e7b7d6d9924bbb612772c6dad2bf36b340e1153df6ecfa0c41283e64991ff236")
    return json({ok:false},403);
  const id=request.headers.get("x-preview-order"), recipient=request.headers.get("x-bloom-preview-email");
  if(!id || !/^[a-f0-9-]{36}$/.test(id) || !recipient)return json({ok:false},400);
  const order=await env.BLOOM_SHOP_DB.prepare("SELECT status,amount_total,currency,cart_json FROM bwcartqa_orders WHERE id=?1 AND customer_email=?2").bind(id,recipient).first();
  if(!order)return json({ok:false},404);
  const delivery=await env.BLOOM_SHOP_DB.prepare("SELECT kind,state,attempts FROM bwcartqa_deliveries WHERE order_id=?1 ORDER BY kind").bind(id).all();
  return json({ok:true,status:order.status,amount:order.amount_total,currency:order.currency,products:JSON.parse(order.cart_json).map(p=>p.id),deliveries:delivery.results});
}
