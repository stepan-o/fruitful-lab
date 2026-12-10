import { campaignQuery } from "./campaign.mjs";

export function checkoutAttribution(consent: boolean, search = window.location.search) {
  if (!consent) return {};
  const params = new URLSearchParams(campaignQuery(search));
  const result: Record<string, string> = Object.fromEntries(params);
  const cookies = Object.fromEntries(document.cookie.split(";").map(item => {
    const [key, ...value] = item.trim().split("="); return [key, value.join("=")];
  }));
  if (cookies._ga && /^GA\d+\.\d+\.\d+\.\d+$/.test(cookies._ga)) result.ga_client_id = cookies._ga.split(".").slice(-2).join(".");
  const epik = params.get("epik") || cookies._epik;
  if (epik && epik.length <= 256) result.epik = epik;
  const gaKey = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.replace("G-", "");
  const sessionCookie = gaKey ? cookies[`_ga_${gaKey}`] : "";
  const sessionId = sessionCookie?.startsWith("GS2.") ? sessionCookie.match(/(?:\.|\$)s(\d+)(?:\$|$)/)?.[1] : sessionCookie?.split(".")[2];
  if (sessionId && /^\d+$/.test(sessionId)) result.ga_session_id = sessionId;
  return result;
}
