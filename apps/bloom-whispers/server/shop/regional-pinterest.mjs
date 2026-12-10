import { choiceName } from "../../lib/shop/cookie-policy.mjs";
import { cookieValue, noticeCookie, noticeVersion, paidLink, pinterestClick, refusalCookie, regionalBasis, regionalRequest } from "../../lib/shop/pinterest-region.mjs";
import { guard,json,requireMethod,requireOrigin,sha256 } from "./security.mjs";
const pendingCookie="bw_pin_pending";
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const attrs="; Path=/api/shop/; HttpOnly; Secure; SameSite=Strict; Max-Age=";
function tokenFrom(request){const t=cookieValue(request.headers.get("cookie"),pendingCookie);return uuid.test(t||"")?t:null;}
export function defaultAttribution(body, request) {
  const cookies=request.headers.get("cookie");
  if(body.pinterestDisabled===true || body.pinterestNotice!==noticeVersion || cookieValue(cookies,noticeCookie)!==noticeVersion ||
    cookieValue(cookies,choiceName)!==undefined || cookieValue(cookies,refusalCookie)==="1" || !regionalRequest(request) || !paidLink(body.attribution)) return null;
  const epik=pinterestClick(body.attribution);
  return {consent:false,basis:regionalBasis,notice_version:noticeVersion,pinterest:true,analytics:false,...(epik?{epik}:{})};
}
export async function withdrawalHandle(request,attribution) {
  if(attribution.pinterest!==true) return null;
  const token=tokenFrom(request)||crypto.randomUUID();
  attribution.withdrawal_hash=await sha256(token);
  return pendingCookie+"="+token+attrs+"172800";
}
export function pinterestPolicy(request,env) {
  return guard(async()=>{
    if(request.method==="POST"){
      requireOrigin(request,new URL(request.url).origin);
      const token=tokenFrom(request);
      if(token){
        const hash=await sha256(token);
        await env.BLOOM_SHOP_DB.prepare(`UPDATE shop_orders SET attribution_json=json_set(json_remove(attribution_json,'$.epik','$.user_agent','$.withdrawal_hash'),'$.pinterest',json('false'))
          WHERE status IN ('pending','paid') AND json_extract(attribution_json,'$.withdrawal_hash')=?1`).bind(hash).run();
      }
      return json({ok:true},200,{"set-cookie":pendingCookie+"="+attrs+"0"});
    }
    requireMethod(request,"GET");
    const cookie=request.headers.get("cookie");
    const requestGpc=request.headers.get("sec-gpc")==="1";
    const canDefault=regionalRequest(request) && cookieValue(cookie,refusalCookie)!=="1" && cookieValue(cookie,choiceName)===undefined;
    return json({mode:canDefault?"opt-out":"opt-in",gpc:requestGpc,notice:noticeVersion},200,{"vary":"Cookie, Sec-GPC","cdn-cache-control":"no-store"});
  });
}
