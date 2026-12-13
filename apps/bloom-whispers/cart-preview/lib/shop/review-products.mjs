import { monarchMedia, poppiesMedia } from "./review-media.mjs";

// Each print has independent checkout and storefront release selections.
export const monarch = {
    id: "BW-036",
    cardName: "Monarch Butterfly on Flower",
    livePrice: { amount: 449, currency: "usd" },
    approvedForSale: false,
    slug: "monarch-butterfly-on-flower",
    name: "Monarch Butterfly on Flower Print, Moody Botanical Wall Art",
    title: "Monarch Butterfly on Flower Print, Moody Botanical Wall Art, Dark Academia Printable, Gothic Floral Decor",
    description: "A monarch butterfly perched on small white flowers against a warm cream ground. Printable botanical wall art from Bloom Whispers.",
    amount: 549,
    currency: "cad",
    license: "Personal use",
    photos: monarchMedia.photos,
    listing: {
      breadcrumb: "Monarch Butterfly on Flower",
      buyLabel: "Buy the print",
      benefit: "A monarch rests on clusters of tiny white flowers. Print this botanical illustration at home or at a local print shop.",
      contents: "One Monarch butterfly design in six printable JPGs, delivered in two ZIPs.",
      frameExample: "For an 8 × 10 inch frame, unzip BW-MONARCHONFLOWER1.zip.",
      sizing: "Choose 6_BW-MONARCH ON FLOWER (4000 x 5000 px).jpg and set the print size to 8 × 10 inches. It fits without cropping.",
      delivery: "Open your private download page after payment or follow the link in your email. Unzip your selected archive and print the JPG for your frame.",
      video: monarchMedia.video,
      finalVideo: monarchMedia.finalVideo,
    },
  };

export const moodyPoppies = {
    id: "BW-013",
    cardName: "Moody Poppies",
    livePrice: { amount: 489, currency: "usd" },
    approvedForSale: false,
    slug: "moody-vintage-poppies",
    name: "Moody Poppies Print, Dark Academia Floral Wall Art",
    title: "Moody Poppies Print, Dark Academia Floral Wall Art (Digital Download)",
    description: "Deep red poppies under a crescent moon. Printable floral wall art in 8 × 10 and 5 × 7 inches.",
    amount: 599,
    currency: "cad",
    license: "Personal use",
    photos: poppiesMedia.photos,
    listing: {
      breadcrumb: "Moody Poppies print",
      buyLabel: "Buy the print",
      benefit: "Frame these deep red poppies in an 8 × 10 or 5 × 7 inch frame. Print at home or at a print shop.",
      contents: "One poppy design in seven JPG sizes, plus a separate PDF printing guide.",
      frameExample: "Unzip MoodyPoppiesPrint.zip and open the Moody Poppies Print folder. For an 8 × 10 frame, print 4_Dark Academia Poppies poster .jpg.",
      sizing: "Choose 8 × 10 inches, portrait, and fit the entire image. For a 5 × 7 frame, print 1_Dark Academia Poppies poster .jpg at 5 × 7 inches.",
      delivery: "Open your private download page after payment or use the link in your email. Download the artwork ZIP and the separate printing guide.",
      video: poppiesMedia.video,
      finalVideo: poppiesMedia.finalVideo,
    },
  };

export const reviewProducts = [monarch, moodyPoppies];
