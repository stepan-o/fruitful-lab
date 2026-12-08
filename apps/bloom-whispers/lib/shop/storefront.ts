import { liveProduct, products } from "./catalog.mjs";
import { reviewProducts } from "./review-products.mjs";

export type CheckoutMode = "test" | "live";

export function storefrontMode(): CheckoutMode | null {
  const live = process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE === "true";
  const pilot = process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT === "true";
  if (live === pilot) return null;
  return live ? "live" : "test";
}

export function storefrontProducts() {
  // Review builds export closed listing pages without enabling either checkout mode.
  if (process.env.BLOOM_SHOP_LISTING_REVIEW === "true"
    && process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE !== "true"
    && process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT !== "true") {
    return [...products, ...reviewProducts];
  }
  // Keep the existing disabled bundle URL on the waitlist site.
  const mode = storefrontMode();
  if (mode === "test") return products;
  const approved = products.filter(product => product.approvedForSale);
  return mode === "live" ? approved.map(liveProduct) : approved;
}

export function shopIndexable() {
  return storefrontMode() === "live" && process.env.BLOOM_SHOP_LIVE_ENABLED === "true";
}
