// Public product information only. Private object keys belong to the server manifest.
export const pilotProduct = Object.freeze({
  id: "BW-030",
  slug: "dopamine-flower-print-set",
  name: "Dopamine Decor Flower Prints · Set of 21",
  title: "Dopamine Decor Flower Print Set of 21",
  description: "Printable wall art in six frame ratios, with a size guide and printing instructions.",
  amount: 1499,
  currency: "cad",
  designs: 21,
  ratios: 6,
  license: "Personal use",
  // This is a provisional test price, not an approved live offer.
});

/** @param {number} amount @param {string} currency */
export function formatPrice(amount = pilotProduct.amount, currency = pilotProduct.currency) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency, currencyDisplay: "code" }).format(amount / 100);
}
