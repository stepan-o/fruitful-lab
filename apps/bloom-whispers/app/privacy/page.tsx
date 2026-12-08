import type { Metadata } from "next";
import Image from "next/image";
import { GlitterField } from "@/components/GlitterField";
import { storefrontMode } from "@/lib/shop/storefront";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";
import styles from "../LegalPage.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Plain-language privacy policy for Bloom Whispers.",
};

export default function PrivacyPage() {
  return (
    <article className={styles.legalPage}>
      <section className={styles.legalHero}>
        <GlitterField className="site-glitter--section" />
        <Image className={styles.heroBloom} src="/assets/flower-white-bloom.png" alt="" width={700} height={875} priority />
        <div className={styles.heroContent}>
          <p className={styles.eyebrow}>Bloom Whispers</p>
          <h1>Privacy Policy</h1>
          <p>A simple note about what we collect, why we collect it, and how to reach us.</p>
        </div>
      </section>

      <div className={styles.contentShell}>
        <div className={styles.legalCard}>
          <p className={styles.updated}>Last updated December 7, 2026</p>

          <section>
            <h2>Our privacy promise</h2>
            <p>
              {SITE_NAME} is a flower-focused editorial website. We only ask for information when it helps us respond to
              you, send updates you requested, or understand what readers are interested in for future content and
              products.
            </p>
          </section>

          <section>
            <h2>Information you choose to share</h2>
            <p>Depending on how the site is connected at launch, you may choose to share:</p>
            <ul>
              <li>Your email address when joining the Bloom Letter or a shop waitlist.</li>
              <li>Your name, email, and message when using a contact or guest inquiry form.</li>
              <li>Quiz answers or product-category clicks that help us understand reader interests.</li>
            </ul>
          </section>

          <section>
            <h2>How we use it</h2>
            <ul>
              <li>To reply to your message or guest pitch.</li>
              <li>To send Bloom Letter notes or waitlist updates if you sign up.</li>
              <li>To improve the site, content, quiz experience, and future shop direction.</li>
              <li>To keep the site working, secure, and easier to use.</li>
            </ul>
          </section>

          <section id="purchase-measurement">
            <h2>Optional purchase measurement</h2>
            <p>
              {storefrontMode() === "live" ? <>
                If you choose purchase measurement at checkout, we send Google Analytics the item, order ID,
                amount and currency. Google may link the purchase to your website visit so we can see which visits
                lead to sales. You can leave the box unchecked and still buy and download your art.
              </> : <>
                At checkout, you can choose to share purchase information with Google Analytics and Pinterest. This helps
                us understand which visits and ads lead to sales. If you opt in, we share the item purchased, order ID,
                amount, and currency. Google may link the purchase to your website visit. Pinterest may also use a coded
                version of your email address to match the purchase to an ad interaction. You can leave the box unchecked
                and still buy and download your art.
              </>}
            </p>
          </section>

          <section>
            <h2>Notes on forms and tools</h2>
            <p>
              Some V1 forms may open your email app or act as visual placeholders until the final newsletter, analytics,
              and form tools are connected. Before public launch, any connected tools should be listed here clearly.
            </p>
          </section>

          <section>
            <h2>Questions</h2>
            <p className={styles.plainNote}>
              This page is a plain-language V1 draft and should be reviewed before public launch. Questions can be sent
              to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
