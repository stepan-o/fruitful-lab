import { dopaminePhotos, spiderLilyPhotos } from "./product-photos.mjs";

// Public product information and provisional CAD test prices. Private file keys stay on the server.
export const products = Object.freeze([
  {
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
    photos: dopaminePhotos,
    overview: {
      src: "/assets/shop/bw030-all-21.webp",
      caption: "All 21 designs",
      alt: "Collection overview showing the 21 flower print designs together",
    },
    printingHeading: "Choose your frame size",
    printingDetails: "Each of the six ZIPs includes all 21 prints. For an 8 × 10 inch frame, choose the 4 × 5 ratio. For A4 paper, choose the ISO A-series files.",
  },
  {
    id: "BW-034",
    slug: "spider-lily-landscape-japandi",
    name: "Spider Lily Landscape Japandi",
    title: "Spider Lily Landscape Japandi",
    description: "A single spider lily print in muted olive and cream.",
    amount: 549,
    currency: "cad",
    designs: 1,
    ratios: 6,
    license: "Personal use",
    photos: spiderLilyPhotos,
    overview: null,
    printingHeading: "About this download",
    printingDetails: "Two ZIP files hold six JPG versions of this design for 2:3, 3:4, 4:5, 5:7, 11:14, and ISO A-series frames. A separate JPG printing guide is included. Test orders deliver a sample file.",
  },
]);

/** @param {string} id */
export function getProductById(id) {
  return products.find(product => product.id === id);
}

/** @param {string} slug */
export function getProductBySlug(slug) {
  return products.find(product => product.slug === slug);
}

/** @param {number} amount @param {string} currency */
export function formatPrice(amount, currency) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency, currencyDisplay: "code" }).format(amount / 100);
}
