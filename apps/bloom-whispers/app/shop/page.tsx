import { FramedShopGrid } from "@/components/shop/FramedShopGrid";
import gridPhotos from "@/lib/shop/grid-photos.json";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EmailSignupForm } from "@/components/EmailSignupForm";
import styles from "./ShopPage.module.css";
import shop from "@/components/shop/Shop.module.css";
import { formatPrice } from "@/lib/shop/catalog.mjs";
import { isListingReview, shopIndexable, storefrontMode, storefrontProducts } from "@/lib/shop/storefront";

const shopCategories = [
  {
    title: "Candles",
    body: "Hand-poured scents inspired by petals, moonlight, and quiet rituals.",
    image: "/assets/shop-home-decor.png",
  },
  {
    title: "Jewelry",
    body: "Wearable flower symbols and little reminders of what is blooming in you.",
    image: "/assets/shop-jewelry.png",
  },
  {
    title: "Printables",
    body: "Art prints, cards, prompts, and digital treasures for the flower-minded.",
    image: "/assets/shop-printables.png",
  },
  {
    title: "Starter Kits",
    body: "Seeds, growing notes, and tiny tools for bringing more flowers home.",
    image: "/assets/shop-seeds-growing-kits.png",
  },
] as const;

export const metadata: Metadata = storefrontMode() || isListingReview() ? {
  title: "Printable Botanical Wall Art",
  description: "Browse printable botanical wall art by Bloom Whispers.",
  alternates: { canonical: "/shop/" },
  robots: { index: shopIndexable(), follow: shopIndexable() },
} : {
  title: "Shop Coming Soon",
  description:
    "Join the Bloom Whispers shop waitlist for flower-inspired goods, ritual pieces, printables, jewelry, and meaningful gifts.",
};

export default function ShopPage() {
  if (storefrontMode() || isListingReview()) {
    const entries = storefrontProducts();
    const catalogLabel = entries.some(p => "cardFormat" in p && p.cardFormat === "Printable craft kit") ? "Botanical prints and paper goods" : "Printable wall art";
    const grid = entries.length > 1 && storefrontMode() !== "test";
    if (grid) {
      const photos: Record<string, { tags: string[]; format: string; primaryAlt: string; scene: string }> = gridPhotos;
      const items = entries.map(product => {
        const photo = photos[product.slug];
        const base = `/assets/shop/grid/${product.slug}`;
        return {
          slug: product.slug, name: product.cardName, price: formatPrice(product.amount, product.currency),
          format: photo?.format ?? ("cardFormat" in product ? product.cardFormat : "Digital download"),
          tags: photo?.tags ?? [], primary: photo ? `${base}-first.webp` : product.photos[0].src,
          primaryAlt: photo?.primaryAlt || product.cardName, second: photo ? `${base}-second.webp` : null,
          scene: photo?.scene ?? "", kit: "cardFormat" in product && product.cardFormat === "Printable craft kit",
        };
      });
      return <FramedShopGrid items={items} catalogLabel={catalogLabel} />;
    }
    return <article className={shop.catalogPage}>
      <h1 className={shop.catalogTitle}>The Bloom Shop</h1>
      <ul className={shop.catalog} aria-label={catalogLabel}>
        {entries.map(product => {
          const photo = "catalogPhoto" in product && product.catalogPhoto ? product.catalogPhoto : product.photos[0];
          return <li key={product.id}>
            <Link href={`/shop/${product.slug}/`} className={shop.catalogCard}>
              <span><Image src={photo.src} alt="" width={300} height={300}
                sizes="(max-width: 480px) 224px, 240px" /></span>
              <div className={shop.catalogDetails}>
                <h2>{product.name}</h2><p>{formatPrice(product.amount, product.currency)}</p>
                <span className={shop.catalogAction}>View print details <span aria-hidden="true">→</span></span>
              </div>
            </Link>
          </li>;
        })}
      </ul>
    </article>;
  }
  return (
    <article className={styles.shopPage}>
      <section className={styles.hero} aria-labelledby="shop-heading">
        <Image
          className={styles.leftFloral}
          src="/assets/shop-floral-left-frame.png"
          alt=""
          width={900}
          height={900}
          priority
        />
        <Image
          className={styles.rightFloral}
          src="/assets/shop-floral-right-frame.png"
          alt=""
          width={900}
          height={900}
          priority
        />
        <div className={styles.glitterField} aria-hidden="true">
          {Array.from({ length: 18 }).map((_, index) => (
            <span className={styles[`glitter${index + 1}`]} key={index} />
          ))}
        </div>

        <div className={styles.panel}>
          <div className={styles.copyColumn}>
            <p className={styles.eyebrow}>The Bloom Shop</p>
            <h1 id="shop-heading">Something beautiful is growing</h1>
            <span className={styles.divider} aria-hidden="true">
              ✦
            </span>
            <p>
              Join the waitlist for first access to the Bloom Whispers shop, a curated collection of
              flower-inspired goods, ritual pieces, and meaningful gifts.
            </p>

            <ul className={styles.promiseList}>
              <li>Thoughtful, flower-inspired creations</li>
              <li>Rooted in nature and meaning</li>
              <li>Made for slow living and simple rituals</li>
              <li>Perfect for gifting or keeping</li>
            </ul>

            <EmailSignupForm
              buttonChildren={
                <>
                  Join the waitlist
                  <span aria-hidden="true">✦</span>
                </>
              }
              buttonLabel="Join the waitlist"
              className={styles.waitlistForm}
              group="shop-waitlist"
              inputIcon={<span aria-hidden="true">✉</span>}
              inputId="shop-page-email"
              inputWrapClassName={styles.inputWrap}
              source="shop_page_waitlist"
            />

            <p className={styles.note}>We will never share your email. Unsubscribe anytime.</p>
          </div>

          <div className={styles.moodboard} aria-label="Bloom shop product preview">
            <p className={styles.collectionLabel}>A curated collection</p>
            <p className={styles.collectionLine}>For the flower lovers & dreamers</p>
            <div className={styles.productStack}>
              {shopCategories.map((category, index) => (
                <Link
                  className={`${styles.productCard} ${styles[`productCard${index + 1}`]}`}
                  href="#shop-waitlist"
                  key={category.title}
                  data-shop-interest={category.title}
                >
                  <Image src={category.image} alt="" width={720} height={520} sizes="(max-width: 900px) 44vw, 280px" />
                  <span>{category.title}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className={styles.categoryRail} id="shop-waitlist">
            {shopCategories.map((category) => (
              <a href="#shop-page-email" className={styles.railItem} key={category.title} data-shop-interest={category.title}>
                <span aria-hidden="true">✦</span>
                <strong>{category.title}</strong>
                <small>{category.body}</small>
              </a>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
