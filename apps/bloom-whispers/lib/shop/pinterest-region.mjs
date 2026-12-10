// US markets reviewed for ordinary, nonsensitive print purchases. Missing data is never a grant.
export const reviewedStates = new Set("CA CO DE IA IN KY MN MT NE NH NJ OR RI TN TX UT VA".split(" "));
export const noticeVersion = "pin-paid-us-20261210";
export const noticeCookie = "bw_pin_notice";
export const refusalCookie = "bw_pin_off";
export const regionalBasis = "regional-pinterest-opt-out";
export function reviewedRegion(country,state) { return country==="US" && reviewedStates.has(state); }
export function regionalRequest(request) {
  return reviewedRegion(request.cf?.country,request.cf?.regionCode) && !["1","true"].includes(String(request.cf?.isEUCountry).toLowerCase())
    && request.headers.get("sec-gpc")!=="1";
}
export function cookieValue(header,name) {
  return (header||"").split(";").map(v=>v.trim()).find(v=>v.startsWith(name+"="))?.slice(name.length+1);
}
export function pinterestClick(source) {
  const value=source?.epik;
  return typeof value==="string" && /^[a-zA-Z0-9_+.=%/-]{1,256}$/.test(value) ? value : "";
}
export function paidLink(source) {
  return !!pinterestClick(source) || (/^pinterest(?:\.com)?$/i.test(source?.utm_source||"") &&
    /^(?:cpc|ppc|cpm|cpa|paid|paid[-_ ]?(?:social|media|pinterest)|social[-_ ]?paid)$/i.test(source?.utm_medium||""));
}
