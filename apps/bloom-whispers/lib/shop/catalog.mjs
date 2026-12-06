// Public product information only. Private object keys belong to the server manifest.
export const pilotProduct = Object.freeze({
  id: "BW-030",
  slug: "dopamine-flower-print-set",
  name: "A little more bloom, a lot more color.",
  title: "Dopamine Decor Flower Print Set of 21",
  description: "Twenty-one joyful botanical prints for a wall that feels like you. Playful flowers, bold color, and little reminders to make room for delight.",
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
