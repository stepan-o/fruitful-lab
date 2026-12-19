import { approvedBatch } from "./approved-batch.mjs";
import { botanicalPrints } from "./botanical-prints.mjs";
import { monarch, moodyPoppies } from "./review-products.mjs";
import { dopaminePhotos, spiderLilyPhotos } from "./product-photos.mjs";

const setGallery = "/assets/shop/bw030-gallery";
const lilyGallery = "/assets/shop/bw034-gallery";
const promoVideo = `${setGallery}/etsy-listing.mp4`;
const galleryTitle = "Dopamine Decor Gallery Wall — Set of 21";
const galleryIntro = "Create your own colorful gallery wall with 21 coordinating flower illustrations and playful quotes.";

// Public product information. Prices are in the smallest currency unit.
export const products = Object.freeze([
  {
    id: "BW-030",
    cardName: "Dopamine Decor Gallery Wall",
    approvedForSale: true,
    slug: "dopamine-flower-print-set",
    name: galleryTitle,
    title: galleryTitle,
    description: `${galleryIntro} Download 126 JPG files in six printing ratios, plus sizing and printing guides.`,
    livePrice: { amount: 1499, currency: "usd" },
    amount: 1499,
    currency: "cad",
    designs: 21,
    ratios: 6,
    license: "Personal use",
    photos: dopaminePhotos,
    catalogPhoto: dopaminePhotos[1],
    listing: {
      breadcrumb: "Dopamine Decor Gallery Wall",
      buyLabel: "Buy the print set",
      benefit: galleryIntro,
      contents: [
        "21 individual art designs",
        "Six printing ratios",
        "126 JPG files",
        "Sizing and printing guides",
        "Instant digital download",
      ],
      frameExample: "For an 8 × 10 inch frame, choose the 4:5 ZIP. For A4 paper, choose the ISO A-series ZIP.",
      sizing: "The set includes files in 2:3, 3:4, 4:5, 5:7, 11:14 and ISO A-series sizes. The size guide lists the frames that fit each file.",
      delivery: "After payment, open your private download page or use the link in your email. Each of the six ZIP files contains all 21 designs in one printing ratio. Download the ZIP for your frame and unzip it to find the JPGs. The two guides are separate PDFs.",
      video: {
        src: `${setGallery}/etsy-artwork.mp4`,
        poster: `${setGallery}/etsy-artwork-poster.jpg`,
        thumbnail: `${setGallery}/thumb-etsy-artwork.jpg`,
        alt: "A gallery wall above a green sofa. The camera moves in on the print reading ‘Fresh flowers, firm boundaries.’",
        caption: "From the gallery wall to a closer look at the prints",
      },
      finalVideo: {
        src: promoVideo,
        poster: `${setGallery}/etsy-video-poster.jpg`,
        thumbnail: `${setGallery}/thumb-etsy-video.jpg`,
        alt: "Bloom Whispers Etsy offer. Buy three or more prints on Etsy and save 50% with code BLOOM50.",
        caption: "Etsy-only offer · Save 50% on three or more prints on Etsy",
      },
    },
  },
  {
    id: "BW-034",
    cardName: "Spider Lily",
    livePrice: { amount: 449, currency: "usd" },
    approvedForSale: false,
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
    listing: {
      video: {
        src: "https://v.etsystatic.com/e/videos/23db/61885720-1625-4eed-822c-44b6fd5431d1/vid_v1.mp4",
        poster: `${lilyGallery}/artwork-poster.webp`,
        thumbnail: `${lilyGallery}/artwork-thumb.webp`,
        alt: "The Spider Lily print framed above a chair in a sunlit room",
        caption: "Spider Lily on the wall · Artwork video",
      },
      finalVideo: {
        src: promoVideo,
        poster: `${lilyGallery}/promo-poster.webp`,
        thumbnail: `${lilyGallery}/promo-thumb.webp`,
        alt: "Bloom Whispers Etsy offer. Buy three or more prints on Etsy and save 50% with code BLOOM50.",
        caption: "Etsy-only offer · Save 50% on three or more prints on Etsy",
      },
      breadcrumb: "Spider Lily print",
      buyLabel: "Buy the print",
      benefit: "One botanical print in six frame ratios. Choose the file for your frame and print at home or at a print shop.",
      contents: "One Spider Lily design in six JPG versions, delivered in two ZIP files, plus a PDF printing guide.",
      frameExample: "For an 8 × 10 inch frame, open “2:3, 4:5 and ISO A-series (ZIP)” and print the JPG marked 4x5 at 8 × 10 inches. For A4 paper, use the JPG marked iso-a-series in the same ZIP.",
      sizing: "The second ZIP holds the 3:4, 5:7 and 11:14 versions. The printing guide lists compatible frame sizes.",
      delivery: "After payment, open your private download page or follow the link in your email. Download the ZIP for your frame and unzip it to find the JPG. The printing guide is a separate PDF.",
    },
  },
]);

// Ready candidates still require a per-product release decision. Existing orders
// keep resolving even if an item is subsequently removed from sale.
export const saleCandidates = [...products, monarch, moodyPoppies, ...botanicalPrints, ...approvedBatch];

export function offeredLive(product, releaseIds = "") {
  return product.approvedForSale || (
    saleCandidates.some(item => item.id === product.id)
    && releaseIds.split(",").map(id => id.trim()).includes(product.id)
  );
}

export function liveProduct(product) {
  return product.livePrice ? { ...product, ...product.livePrice } : product;
}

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
