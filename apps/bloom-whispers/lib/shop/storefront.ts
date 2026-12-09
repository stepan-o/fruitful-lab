import { approvedBatch } from "./approved-batch.mjs";
import { liveProduct, offeredLive, products, saleCandidates } from "./catalog.mjs";
import { botanicalPrints } from "./botanical-prints.mjs";
import { reviewProducts } from "./review-products.mjs";

export type CheckoutMode = "test" | "live";

export function storefrontMode(): CheckoutMode | null {
  const live = process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE === "true";
  const pilot = process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT === "true";
  if (live === pilot) return null;
  return live ? "live" : "test";
}

export function isListingReview() {
  return process.env.BLOOM_SHOP_LISTING_REVIEW === "true"
    && process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE !== "true"
    && process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT !== "true";
}

export function storefrontProducts() {
  // Review builds export closed listing pages without enabling either checkout mode.
  if (isListingReview()) {
    return [...products, ...reviewProducts, ...botanicalPrints, ...approvedBatch].map(liveProduct);
  }
  // Keep the existing disabled bundle URL on the waitlist site.
  const mode = storefrontMode();
  if (mode === "test") return products;
  const approved = products.filter(product => product.approvedForSale);
  return mode === "live"
    ? saleCandidates.filter(p => offeredLive(p, process.env.BLOOM_SHOP_PUBLISHED_PRODUCTS)).map(liveProduct)
    : approved;
}

export function shopIndexable() {
  return storefrontMode() === "live" && process.env.BLOOM_SHOP_LIVE_ENABLED === "true";
}
