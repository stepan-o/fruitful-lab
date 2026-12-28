// Only marketing parameters may travel between public shop URLs.
export const campaignKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "epik"];

export function campaignQuery(search) {
  const source = new URLSearchParams(search), picked = new URLSearchParams();
  for (const key of campaignKeys) {
    const value = source.get(key);
    if (value && value.length <= 256 && !/[\x00-\x1f<>]/.test(value)) picked.set(key, value);
  }
  return picked.toString();
}
