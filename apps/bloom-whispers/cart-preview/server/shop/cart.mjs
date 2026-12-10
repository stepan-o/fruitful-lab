import { requireProduct, checkoutFilesVersion, requireFiles } from "./catalog.mjs";
import { configuredPriceId, stripe } from "./providers.mjs";
import { ShopError } from "./security.mjs";

export function readCart(order) { return order.cart_json ? JSON.parse(order.cart_json) : null; }

export async function cartLines(env, ids, mode) {
  if (env.BLOOM_SHOP_CART_ENABLED !== "true") throw new ShopError(403, "Cart checkout is not available here.");
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 30 || ids.some(id => typeof id !== "string") || new Set(ids).size !== ids.length)
    throw new ShopError(400, "Choose each print once, then try checkout again.");
  const lines = [];
  for (const id of ids) {
    const p = requireProduct(id, "live", env.BLOOM_SHOP_RELEASE_PRODUCTS);
    const version = checkoutFilesVersion(env,id,mode);
    await requireFiles(env,id,version);
    const line = {id, title:p.cardName, amount:p.amount, currency:p.currency, version, priceId:null};
    if (p.currency !== "usd") throw new ShopError(503,"This product is being prepared.");
    if (mode === "live") {
      const priceId = configuredPriceId(env,p,mode), price=await stripe(env,`prices/${priceId}`);
      if(price.id!==priceId || price.livemode!==true || price.active!==true || price.type!=="one_time" || price.recurring || price.currency!==p.currency || price.unit_amount!==p.amount || price.tax_behavior!=="inclusive" || (p.id!=="BW-030" && price.metadata?.bloom_product_id!==p.id)) throw new ShopError(503,"This price is being verified.");
      line.priceId=priceId;
    }
    lines.push(line);
  }
  return lines;
}

export function addCartPrices(form, lines) {
  // Only Bloom Whispers cart sessions override the shared account's appearance.
  form.set("branding_settings[display_name]", "Bloom Whispers");
  form.set("branding_settings[logo][type]", "url");
  form.set("branding_settings[logo][url]", "https://bloomwhispers.com/assets/bloom%20whispers%20assets%20logo.png");
  form.set("branding_settings[button_color]", "#203f35");
  form.set("branding_settings[background_color]", "#fffdf7");
  form.set("branding_settings[border_style]", "rounded");
  form.set("currency","usd"); form.set("adaptive_pricing[enabled]","false");
  lines.forEach((line,i)=>{
    const k=`line_items[${i}]`; form.set(k+"[quantity]","1");
    if(line.priceId) form.set(k+"[price]",line.priceId);
    else {
      form.set(k+"[price_data][currency]","usd"); form.set(k+"[price_data][unit_amount]",String(line.amount));
      form.set(k+"[price_data][tax_behavior]","inclusive");
      form.set(k+"[price_data][product_data][name]",line.title);
      form.set(k+"[price_data][product_data][metadata][bloom_product_id]",line.id);
    }
  });
}

export function matchCartLines(lines, items, mode) {
  if(items?.has_more!==false || !Array.isArray(items.data) || items.data.length!==lines.length) return false;
  const seen=new Set();
  for(const {price,quantity} of items.data){
    if(!price || quantity!==1 || price.type!=="one_time" || price.tax_behavior!=="inclusive" || price.livemode!==(mode==="live")) return false;
    const line=lines.find(v=>v.priceId ? v.priceId===price.id : mode==="test" && price.product?.metadata?.bloom_product_id===v.id);
    if(!line || seen.has(line.id) || price.currency!==line.currency || price.unit_amount!==line.amount) return false;
    seen.add(line.id);
  }
  return true;
}
