import type { CheckoutMode } from "./storefront";

export function checkoutAttribution(consent: boolean, mode: CheckoutMode = "test") {
  if (!consent) return {};
  const params = new URLSearchParams(window.location.search);
  const result: Record<string, string> = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid"]) {
    const value = params.get(key);
    if (value) result[key] = value.slice(0, 256);
  }
  const cookies = Object.fromEntries(document.cookie.split(";").map(item => {
    const [key, ...value] = item.trim().split("="); return [key, value.join("=")];
  }));
  if (cookies._ga && /^GA\d+\.\d+\.\d+\.\d+$/.test(cookies._ga)) result.ga_client_id = cookies._ga.split(".").slice(-2).join(".");
  if (mode === "test") {
    const epik = cookies._epik || params.get("epik");
    if (epik) result.epik = epik.slice(0, 256);
  }
  const gaKey = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.replace("G-", "");
  const sessionCookie = gaKey ? cookies[`_ga_${gaKey}`] : "";
  const sessionId = sessionCookie?.startsWith("GS2.") ? sessionCookie.match(/(?:\.|\$)s(\d+)(?:\$|$)/)?.[1] : sessionCookie?.split(".")[2];
  if (sessionId && /^\d+$/.test(sessionId)) result.ga_session_id = sessionId;
  return result;
}
