import Image from "next/image";
import Link from "next/link";
import { CheckoutButton } from "./CheckoutButton";
import { formatPrice, pilotProduct } from "@/lib/shop/catalog.mjs";
import styles from "./Shop.module.css";

export function ProductPage() {
  const enabled = process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT === "true";
  return <article className={styles.page}>
    <div className={styles.intro}><Link href="/shop">The Bloom Shop</Link><span aria-hidden="true"> / </span><span>Colorful botanical prints</span></div>
    <div className={styles.product}>
      <figure className={styles.artwork}>
        <Image src="/assets/shop-printables.png" alt="Bloom Whispers shop illustration of botanical stationery on cream paper" width={1512} height={1040} sizes="(max-width: 760px) calc(100vw - 40px), 48vw" />
        <figcaption>Bloom Shop illustration. The collection preview will be added before launch. This is a digital download.</figcaption>
      </figure>
      <div className={styles.details}>
        <p className={styles.eyebrow}>For your wonderfully colorful corner</p>
        <h1>{pilotProduct.name}</h1>
        <p className={styles.description}>{pilotProduct.description}</p>
        <p className={styles.specs}>21 designs <span>✦</span> 6 print ratios <span>✦</span> Digital download</p>
        <div className={styles.price}><strong>{formatPrice()}</strong><span>Provisional preview price</span></div>
        {enabled ? <CheckoutButton /> : <p className={styles.testNote}>This collection is being prepared for the Bloom Shop. <Link href="/shop">Join the shop waitlist →</Link></p>}
        <p className={styles.license}>Personal use · Print at home or with your favorite print shop.</p>
      </div>
    </div>
    <section className={styles.included} aria-labelledby="included-title">
      <div><p className={styles.eyebrow}>From a little file to your favorite wall</p><h2 id="included-title">Make room for delight.</h2></div>
      <div><h3>What’s in the collection</h3><p>21 coordinated botanical designs, organized for six print ratios, with a size guide and printing notes. Choose the pieces that speak to you and build a wall at your own pace.</p></div>
      <div><h3>How it finds you</h3><p>After payment, open your private download page. We’ll email the access link too, so you can return when you’re ready to print.</p><Link href="/contact">Need a little help? Send us a note →</Link></div>
    </section>
  </article>;
}
