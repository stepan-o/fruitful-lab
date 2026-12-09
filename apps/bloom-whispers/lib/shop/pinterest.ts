type Queue = ((...args: unknown[]) => void) & { queue: unknown[][]; version: string };
type TagWindow = Window & { pintrk?: Queue };
const viewed = new Set<string>();

// Only the buyer's explicit choice on a public product page can load this tag.
// Paid Checkout is sent by the webhook alone, never by a receipt page or browser.
export function optedInProductVisit(productId: string, tagId = process.env.NEXT_PUBLIC_PINTEREST_TAG_ID) {
  if (!tagId || !/^\d+$/.test(tagId) || !/^\/shop\/[a-z0-9-]+\/?$/.test(location.pathname)
    || location.pathname.startsWith("/shop/order") || viewed.has(productId)) return;
  const w = window as TagWindow;
  if (!w.pintrk) {
    const tag = Object.assign((...args: unknown[]) => { tag.queue.push(args); }, { queue: [] as unknown[][], version: "3.0" });
    w.pintrk = tag;
    const js = document.createElement("script");
    js.async = true; js.src = "https://s.pinimg.com/ct/core.js"; document.head.appendChild(js);
    tag("load", tagId);
  }
  viewed.add(productId);
  w.pintrk("page");
  w.pintrk("track", "pagevisit", { product_id: productId, line_items: [{ product_id: productId }] });
}
