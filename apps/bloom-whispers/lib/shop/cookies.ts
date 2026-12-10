"use client";
import { useSyncExternalStore } from "react";
import { choiceName, choiceLifetime, cookieChoice } from "./cookie-policy.mjs";
import { forgetCartCampaign } from "./cart-campaign";

const event = "bw-cookie-settings";
export const hasGpc = () => typeof navigator !== "undefined" && (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl === true;
export function getChoices() { try { return cookieChoice(document.cookie, hasGpc()); } catch { return null; } }
function flags() { const pref=getChoices(); return pref ? (pref.analytics ? "1" : "0")+(pref.pinterest ? "1" : "0") : ""; }
function subscribe(notify:()=>void) {
  const events = [event,"storage","focus","pageshow"];
  events.forEach(name=>window.addEventListener(name,notify));
  return ()=>events.forEach(name=>window.removeEventListener(name,notify));
}
export function useChoices() { return useSyncExternalStore(subscribe,flags,()=>""); }
function clearCookies(analytics:boolean,pinterest:boolean) {
  const host=location.hostname;
  for(const field of document.cookie.split(";")) {
    const name=field.trim().split("=")[0];
    if (!(analytics && /^(?:_ga(?:_|$)|_clck$|_clsk$)/.test(name)) && !(pinterest && /^_(?:pin_unauth|epik|derived_epik)$/.test(name))) continue;
    for(const scope of ["", "; Domain="+host, ...(host.endsWith(".bloomwhispers.com") ? ["; Domain=bloomwhispers.com"]:[])])
      document.cookie=name+"=; Path=/; Max-Age=0"+scope;
  }
}
export function saveChoices(analytics:boolean,pinterest:boolean) {
  const old=getChoices(), ads=pinterest && !hasGpc(), now=Math.floor(Date.now()/1000);
  try {
    document.cookie=choiceName+"=v3."+Number(analytics)+Number(ads)+"."+now+"; Path=/; Max-Age="+choiceLifetime+"; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");
    const saved=getChoices();
    if (!saved || saved.analytics!==analytics || saved.pinterest!==ads) return false;
    if (!old) forgetCartCampaign();
    if (!analytics || !ads) {
      clearCookies(!analytics,!ads);
      if (!old || (old.analytics && !analytics) || (old.pinterest && !ads)) forgetCartCampaign();
    }
    window.dispatchEvent(new Event(event));
    try { localStorage.setItem(event, String(Date.now())); } catch { /* Cross-tab focus also refreshes. */ }
    return true;
  } catch { return false; }
}
