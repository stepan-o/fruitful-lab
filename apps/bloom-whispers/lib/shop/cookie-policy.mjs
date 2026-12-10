import { regionalBasis } from "./pinterest-region.mjs";
export const choiceName = "bw_cookie_choices";
export const choiceVersion = "shop-cookies-v3";
export const choiceLifetime = 180 * 86400;

export function cookieChoice(header, gpc = false, now = Math.floor(Date.now()/1000)) {
  const raw = (header || "").split(";").map(x => x.trim()).find(x => x.startsWith(choiceName + "="));
  const match = raw?.slice(choiceName.length + 1).match(/^v3\.([01])([01])\.(\d{1,12})$/);
  if (!match || +match[3] > now || now - +match[3] >= choiceLifetime) return null;
  return { analytics: match[1] === "1", pinterest: !gpc && match[2] === "1", savedAt: +match[3] };
}

export function permitsDelivery(a, kind, test) {
  if (a?.basis === regionalBasis) return kind === "pinterest" && a.pinterest === true;
  if (a?.consent !== true) return false;
  if (a.consent_version === choiceVersion) return kind === "ga4" ? a.analytics === true : kind === "pinterest" && a.pinterest === true;
  return kind === "ga4" || (kind === "pinterest" && a.pinterest !== false && (test || a.consent_version === "shop-google-pinterest-v2"));
}

export function permittedField(key, analytics, pinterest) {
  if (key.startsWith("utm_")) return analytics || pinterest;
  if (key === "epik") return pinterest;
  return analytics && ["ga_client_id","ga_session_id","gclid","gbraid","wbraid"].includes(key);
}
