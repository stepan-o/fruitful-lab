import Image from "next/image";
import Link from "next/link";
import { CheckoutButton } from "./CheckoutButton";
import { formatPrice, pilotProduct } from "@/lib/shop/catalog.mjs";
import styles from "./Shop.module.css";

export function ProductPage() {
  const enabled = process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT === "true";
  return <article className={styles.page}>
    <div className={styles.intro}><Link href="/shop">The Bloom Shop</Link><span aria-hidden="true"> / </span><span>Colorful botanical prints</span></div>
    <section className={styles.product} aria-labelledby="product-title">
      <header className={styles.details}>
        <p className={styles.eyebrow}>Digital download</p>
        <h1 id="product-title">{pilotProduct.name}</h1>
        <p className={styles.description}>{pilotProduct.description}</p>
      </header>
      <figure className={styles.artwork}>
        <Image src="/assets/shop/bw030-gallery-wall.webp" alt="Eight colorful flower prints from the set displayed in frames on a gallery wall" width={1280} height={1280} preload sizes="(max-width: 760px) min(64vw, 360px), (max-width: 1280px) 48vw, 576px" />
      </figure>
      <figure className={styles.overview}>
        <figcaption id="included-title">All 21 designs</figcaption>
        <div className={styles.overviewCrop}>
          <Image src="/assets/shop/bw030-all-21.webp" alt="Collection overview showing the 21 flower print designs together" width={1280} height={1280} loading="eager" sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 960px) 44vw, 416px" />
        </div>
      </figure>
      <div className={styles.purchase}>
        <div className={styles.price}><strong>{formatPrice()}</strong><span>Provisional preview price</span></div>
        {enabled ? <CheckoutButton /> : <p className={styles.testNote}>This collection is being prepared for the Bloom Shop. <Link href="/shop">Join the shop waitlist →</Link></p>}
        <p className={styles.license}>Personal use · Print at home or with your favorite print shop.</p>
      </div>
    </section>
    <section className={styles.included} aria-label="Printing and delivery">
      <div>
        <h2>Choose your frame size</h2>
        <p>Each of the six ZIPs includes all 21 prints. For an 8 × 10 inch frame, choose the 4 × 5 ratio. For A4 paper, choose the ISO A-series files.</p>
      </div>
      <div>
        <h2>Get your downloads</h2>
        <p>After payment, open your private download page. We’ll email you the access link so you can return when you’re ready to print.</p>
        <Link href="/contact">Contact Bloom Whispers</Link>
      </div>
    </section>
  </article>;
}
