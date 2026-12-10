import { campaignQuery } from "./campaign.mjs";
import { permittedField } from "./cookie-policy.mjs";
import { checkoutAttribution } from "./browser";

const key = "bw-shop-cart-campaign-v1";
const maxAge = 7 * 24 * 60 * 60 * 1000;

export function forgetCartCampaign() {
  try { localStorage.removeItem(key); } catch { /* Storage is optional. */ }
}

// Keep only the identifiers allowed by this browser’s saved settings.
// Save a single tagged visit, never a mix of identifiers from different URLs.
export function cartCampaign(consent: boolean, now = Date.now(), prefs = {analytics:true,pinterest:true}): string {
  if (!consent) return "";
  const publicShop = /^\/shop(?:\/[a-z0-9-]+)?\/?$/.test(location.pathname)
    && !/^\/shop\/order(?:\/|$)/.test(location.pathname);
  const clean=(query:string)=>new URLSearchParams(Array.from(new URLSearchParams(campaignQuery(query))).filter(([k])=>permittedField(k,prefs.analytics,prefs.pinterest))).toString();
  const current = publicShop ? clean(location.search) : "";
  let previous = "";
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const entry = JSON.parse(raw);
        if (typeof entry?.query === "string" && Number.isFinite(entry.expires)
            && entry.expires > now && entry.expires <= now + maxAge) {
          previous = clean(entry.query);
          if(previous && previous!==entry.query) localStorage.setItem(key,JSON.stringify({query:previous,expires:entry.expires}));
        }
      } catch { /* Discard malformed or obsolete data. */ }
      if (!previous) localStorage.removeItem(key);
    }
    if (current && current !== previous) {
      localStorage.setItem(key, JSON.stringify({ query: current, expires: now + maxAge }));
    }
  } catch { /* A blocked store must not stop a purchase. */ }
  return current || previous;
}

export function cartCheckoutAttribution(consent: boolean) {
  return consent ? checkoutAttribution(true, cartCampaign(true)) : {};
}
