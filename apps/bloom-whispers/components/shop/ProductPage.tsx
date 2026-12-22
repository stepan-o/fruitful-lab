import Link from "next/link";
import { formatPrice, offeredLive } from "@/lib/shop/catalog.mjs";
import { isListingReview, storefrontMode, type storefrontProducts } from "@/lib/shop/storefront";
import { AddToCart, BuySetNow } from "./Cart";
import { CheckoutButton, DirectPurchaseFallback } from "./CheckoutButton";
import { ProductGallery } from "./ProductGallery";
import styles from "./ProductListing.module.css";

type Product = ReturnType<typeof storefrontProducts>[number];

export function ProductPage({ product }: { product: Product }) {
  const mode = storefrontMode();
  const enabled = mode === "test" || (mode === "live" && offeredLive(product, process.env.BLOOM_SHOP_PUBLISHED_PRODUCTS));
  const { listing } = product;
  const bundle = product.id === "BW-030";
  const price = formatPrice(product.amount, product.currency);
  const buttonPrice = bundle && product.currency === "usd"
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(product.amount / 100)
    : undefined;
  const sizeGuide = bundle ? product.photos.find((photo: { src: string }) => photo.src.endsWith("/size-guide.webp")) : undefined;

  return <article className={bundle ? `${styles.page} ${styles.bundle}` : styles.page}>
    <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span>
      <Link href="/shop">The Bloom Shop</Link><span aria-hidden="true">/</span>
      <span aria-current="page">{listing.breadcrumb}</span>
    </nav>
    <Link href="/shop" className={styles.backLink}><span aria-hidden="true">←</span> Back to shop</Link>
    <section className={styles.product} aria-labelledby="product-title">
      <div className={styles.art}>
        <ProductGallery key={product.id} photos={product.photos} video={listing.video} finalVideo={listing.finalVideo} layout="listing" bundle={bundle} />
      </div>
      <div className={styles.information}>
        <header className={styles.summary}>
          <p className={styles.format}>{bundle ? "Instant download" : "Digital download"}</p>
          <h1 id="product-title">{bundle ? <>{product.cardName}<span className={styles.setCount}> — Set of 21</span></> : product.name}</h1>
          <p className={styles.byline}>Designed by <Link href="/about">Bloom Whispers</Link></p>
          <p className={styles.price}>{price}</p>
          {!product.approvedForSale && !enabled && !isListingReview() && <p className={styles.priceNote}>Provisional preview price</p>}
          <p className={styles.benefit}>{listing.benefit}</p>
          {bundle && <p className={styles.printNote}><strong className={styles.mobileCount}>21 printable designs. </strong>Print at home or at a print shop. No physical items will be shipped.</p>}
        </header>
        <div className={styles.actions}>
          {process.env.NEXT_PUBLIC_BLOOM_SHOP_CART === "true" && (enabled || isListingReview()) ? <>
            <AddToCart id={product.id} price={buttonPrice} />
            {enabled && mode === "live" && (bundle ? <BuySetNow id={product.id} /> : <DirectPurchaseFallback productId={product.id} buyLabel={listing.buyLabel} />)}
          </> : enabled && mode
            ? <CheckoutButton productId={product.id} mode={mode} buyLabel={listing.buyLabel} listing />
            : <div className={styles.checkout}>
                <button className={styles.buy} type="button" disabled aria-describedby="listing-closed">{listing.buyLabel}</button>
                <p id="listing-closed" className={styles.status}>{isListingReview() ? "Private listing preview." : "Checkout is closed."} <Link href="/shop">Back to the shop</Link></p>
              </div>}
        </div>
        {bundle && <div className={styles.bundleDetails}>
          <p>Designed by <Link href="/about">Bloom Whispers</Link></p>
          <p>Mix colorful flowers and playful quotes. Print a few favorites or hang all 21.</p>
          <p>Fits 8 × 10, 11 × 14 and A4 frames, plus more sizes. Your download link arrives by email.</p>
        </div>}
        <div className={styles.disclosures}>
          <details open>
            <summary>What’s included</summary>
            <div className={styles.detailBody}>
              {Array.isArray(listing.contents)
                ? <ul>{listing.contents.map((item: string) => <li key={item}>{item}</li>)}</ul>
                : <p>{listing.contents}</p>}
              <p>{product.license}.</p>
            </div>
          </details>
          <details>
            <summary>Sizes &amp; printing</summary>
            <div className={styles.detailBody}>
              <p>{listing.frameExample}</p>
              <p>{listing.sizing}</p>
              {sizeGuide && <a className={styles.guideLink} href={sizeGuide.src} target="_blank" rel="noopener">Open the print size guide ↗</a>}
            </div>
          </details>
          <details>
            <summary>How to download</summary>
            <div className={styles.detailBody}>
              <p>{listing.delivery}</p>
              <p>Your download link stays valid for 30 days. Save the files to your device to print them later.</p>
            </div>
          </details>
        </div>
        <p className={styles.support}>Questions about sizing or your order? <Link href={bundle ? "/contact/?topic=print-help#general-contact" : "/contact"}>Contact Bloom Whispers</Link></p>
      </div>
    </section>
  </article>;
}
