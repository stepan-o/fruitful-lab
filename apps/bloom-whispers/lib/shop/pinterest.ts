type Queue = ((...args: unknown[]) => void) & { queue: unknown[][]; version: string };
type TagWindow = Window & { pintrk?: Queue };
const viewed = new Set<string>();

// A consented shop-grid visit carries no product IDs. A listing visit uses only that listing.
// Paid Checkout is sent by the webhook alone, never by a receipt page or browser.
export function optedInShopVisit(productId?: string, tagId = process.env.NEXT_PUBLIC_PINTEREST_TAG_ID) {
  const path = location.pathname.replace(/\/$/, "");
  const grid = path === "/shop";
  if (!tagId || !/^\d+$/.test(tagId) || (grid ? !!productId : !productId || !/^\/shop\/[a-z0-9-]+$/.test(path) || path === "/shop/order")
      || viewed.has(path)) return;
  const w = window as TagWindow;
  if (!w.pintrk) {
    const tag = Object.assign((...args: unknown[]) => { tag.queue.push(args); }, { queue: [] as unknown[][], version: "3.0" });
    w.pintrk = tag;
    const js = document.createElement("script");
    js.async = true; js.src = "https://s.pinimg.com/ct/core.js"; document.head.appendChild(js);
    tag("load", tagId);
  }
  viewed.add(path);
  w.pintrk("page");
  if (productId) w.pintrk("track", "pagevisit", { product_id: productId, line_items: [{ product_id: productId }] });
  else w.pintrk("track", "pagevisit");
}
