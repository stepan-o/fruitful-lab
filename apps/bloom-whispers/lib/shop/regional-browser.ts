import { choiceName } from "./cookie-policy.mjs";
import { cookieValue, noticeCookie, noticeVersion, paidLink, pinterestClick, refusalCookie } from "./pinterest-region.mjs";

const key="bw-pin-paid-visit", maxAge=7*86400000;
let shown=false, refused=false;
const gpc=()=> (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true;
const cookie=(name:string,value:string,age?:number)=>{document.cookie=name+"="+value+"; Path=/; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"")+(age===undefined?"":"; Max-Age="+age);};
export function hasPinRefusal() {
  try { if(refused || cookieValue(document.cookie,refusalCookie)==="1") return true; } catch {return true;}
  try { return localStorage.getItem(refusalCookie)==="1"; } catch {return false;}
}
export function clearRegionalVisit() {
  shown=false;
  try { cookie(noticeCookie,"",0); localStorage.removeItem(key); } catch {}
}
export function rememberPinChoice(allowed:boolean) {
  refused=!allowed;
  clearRegionalVisit();
  // Keep an opt-out independently of the 180-day analytics setting.
  try { cookie(refusalCookie,allowed?"":"1",allowed?0:400*86400); } catch {}
  try { if(allowed)localStorage.removeItem(refusalCookie);else localStorage.setItem(refusalCookie,"1"); } catch {}
  try { if(!allowed && cookieValue(document.cookie,refusalCookie)==="1")refused=false; } catch {}
}
export function withdrawPendingPinterest() {
  try { if(typeof fetch==="function") void Promise.resolve(fetch("/api/shop/pinterest-region",{method:"POST",credentials:"same-origin",keepalive:true,cache:"no-store"})).catch(()=>{}); } catch {}
}
function eligible() {
  try { return !gpc() && !hasPinRefusal() && cookieValue(document.cookie,choiceName)===undefined; } catch { return false; }
}
export function noteRegionalNotice() {
  if(!eligible() || document.visibilityState==="hidden") return;
  if(document.querySelector("dialog[open]") && cookieValue(document.cookie,noticeCookie)!==noticeVersion)return;
  try {
    cookie(noticeCookie,noticeVersion); shown=cookieValue(document.cookie,noticeCookie)===noticeVersion;
    if(shown) readVisit();
  } catch {shown=false;}
}
export function suspendRegionalNotice() { shown=false; }
function readVisit():Record<string,string>|null {
  const params=Object.fromEntries(new URLSearchParams(location.search));
  const onShop=/^\/shop(?:\/[\w-]+)?\/?$/.test(location.pathname)&&!location.pathname.startsWith("/shop/order");
  if(!onShop) return null;
  const epik=pinterestClick(params);
  if(paidLink(params)) {
    const v:Record<string,string>=epik?{epik}:{utm_source:"pinterest",utm_medium:"paid"};
    try {localStorage.setItem(key,JSON.stringify({source:v,until:Date.now()+maxAge}));}catch{}
    return v;
  }
  try {
    if(params.utm_source) {localStorage.removeItem(key);return null;}
    const value=JSON.parse(localStorage.getItem(key)||"null");
    if(value && Number.isFinite(value.until) && value.until>Date.now() && value.until<=Date.now()+maxAge && paidLink(value.source))
      return pinterestClick(value.source)?{epik:pinterestClick(value.source)}:{utm_source:"pinterest",utm_medium:"paid"};
    localStorage.removeItem(key);
  }catch{}
  return null;
}
export function defaultPinterestFields() {
  if(!shown || !eligible() || cookieValue(document.cookie,noticeCookie)!==noticeVersion) return null;
  const source=readVisit();
  return source?{pinterestNotice:noticeVersion,attribution:source}:null;
}
