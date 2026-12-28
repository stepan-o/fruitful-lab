import Image from "next/image";
import Link from "next/link";
import { ProductGallery } from "./ProductGallery";
import { CheckoutButton } from "./CheckoutButton";
import { formatPrice, type products } from "@/lib/shop/catalog.mjs";
import styles from "./Shop.module.css";

type Product = (typeof products)[number];

export function ProductPage({ product }: { product: Product }) {
  const enabled = process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT === "true";
  return <article className={styles.page}>
    <div className={styles.intro}><Link href="/shop">The Bloom Shop</Link><span aria-hidden="true"> / </span><span>{product.name}</span></div>
    <section className={styles.product} aria-labelledby="product-title">
      <header className={styles.details}>
        <p className={styles.eyebrow}>Digital download</p>
        <h1 id="product-title">{product.name}</h1>
        <p className={styles.description}>{product.description}</p>
      </header>
      <ProductGallery key={product.id} photos={product.photos} />
      {product.overview && <figure className={styles.overview}>
        <figcaption>{product.overview.caption}</figcaption>
        <div className={styles.overviewCrop}>
          <Image src={product.overview.src} alt={product.overview.alt} width={1280} height={1280} loading="eager" sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 960px) 44vw, 416px" />
        </div>
      </figure>}
      <div className={styles.purchase}>
        <div className={styles.price}><strong>{formatPrice(product.amount, product.currency)}</strong><span>Provisional preview price</span></div>
        {enabled ? <CheckoutButton key={product.id} productId={product.id} /> : <p className={styles.testNote}>This print is being prepared for the Bloom Shop. <Link href="/shop">Join the shop waitlist →</Link></p>}
        <p className={styles.license}>{product.license} · Print at home or with your favorite print shop.</p>
      </div>
    </section>
    <section className={styles.included} aria-label="Printing and delivery">
      <div>
        <h2>{product.printingHeading}</h2>
        <p>{product.printingDetails}</p>
      </div>
      <div>
        <h2>Get your downloads</h2>
        <p>After payment, open your private download page. We’ll email you the access link so you can return when you’re ready to print.</p>
        <Link href="/contact">Contact Bloom Whispers</Link>
      </div>
    </section>
  </article>;
}
