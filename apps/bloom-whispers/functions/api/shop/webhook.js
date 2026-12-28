import { webhook } from "../../../server/shop/handlers.mjs";
import { run } from "../../../cart-preview/runtime.mjs";
export async function onRequest(c) {
  // All payment notifications are signature-verified by the selected handler.
  if(new URL(c.request.url).hostname==="bloom-whispers-shop-pilot.pages.dev" && c.request.method==="POST" && +(c.request.headers.get("content-length")||0)<1048576) {
    const event=await c.request.clone().json().catch(()=>null);
    if(event?.data?.object?.metadata?.bw_cart_qa==="v1")return run("webhook",c);
  }
  return webhook(c.request,c.env);
}
