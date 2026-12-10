import { campaignQuery } from "./campaign.mjs";
import { checkoutAttribution } from "./browser";

const key = "bw-shop-cart-campaign-v1";
const maxAge = 7 * 24 * 60 * 60 * 1000;

export function forgetCartCampaign() {
  try { localStorage.removeItem(key); } catch { /* Storage is optional. */ }
}

// Called only for a nonempty cart with an affirmative measurement choice.
// Save a single tagged visit, never a mix of identifiers from different URLs.
export function cartCampaign(consent: boolean, now = Date.now()): string {
  if (!consent) return "";
  const publicShop = /^\/shop(?:\/[a-z0-9-]+)?\/?$/.test(location.pathname)
    && !/^\/shop\/order(?:\/|$)/.test(location.pathname);
  const current = publicShop ? campaignQuery(location.search) : "";
  let previous = "";
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const entry = JSON.parse(raw);
        if (typeof entry?.query === "string" && Number.isFinite(entry.expires)
            && entry.expires > now && entry.expires <= now + maxAge) previous = campaignQuery(entry.query);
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
