import type { Metadata } from "next";
import Image from "next/image";
import { GlitterField } from "@/components/GlitterField";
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
          <p className={styles.updated}>Last updated December 10, 2026</p>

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
            <h2>Cookie settings and purchase measurement</h2>
            <p>Use Cookie settings in the footer to choose analytics, advertising, both, or essential cookies only. This browser remembers your cookie choices for up to 180 days. We also keep a Pinterest opt-out in this browser until you change it or clear site data. You can change it at any time. Your cart, payments, confirmation emails and downloads work with essential cookies alone.</p>
            <p>With analytics enabled, Google Analytics measures visits and receives paid order IDs, items, currency, revenue and tax. Microsoft Clarity helps us understand how visitors use the site through session recordings and heatmaps. Private receipt pages are excluded from these tools.</p>
            <p>When you switch on advertising, the Pinterest tag measures shop and product visits. After payment, we send Pinterest the order ID, items, currency and total through its Conversions API. Pinterest can use a hashed email address, browser information and an available Pinterest click ID to match the purchase to an ad. A browser’s Global Privacy Control signal turns Pinterest advertising measurement off.</p>
            <p>In selected U.S. states, we show a notice on the site. If you buy after clicking a Pinterest ad and have not opted out, we send Pinterest a purchase confirmation, order ID, amount, currency, a hashed version of your email and an available Pinterest click ID. Pinterest uses this information to match purchases, measure advertising and target ads. This limited reporting does not turn on browsing tags. Everywhere else, including when we cannot determine the region, we wait for you to allow advertising.</p>
            <p>Choose Essential only or use Do Not Sell or Share My Personal Information in the footer to stop Pinterest reporting. We also honor Global Privacy Control. Your opt-out applies to this browser, including eligible orders that have not yet been reported. You can also change your <a href="https://www.pinterest.com/settings/privacy-and-data">Pinterest personalization settings</a> or use <a href="https://optout.aboutads.info/">AdChoices</a>. If you enable the Pinterest tag, Pinterest may use cookies and similar technologies to measure visits and deliver targeted ads.</p>
            <p>We can keep permitted campaign details in this browser for up to seven days. Checkout checks your preferences before reporting a purchase. We never send a private download link to these services.</p>
          </section>

          <section>
            <h2>Questions</h2>
            <p className={styles.plainNote}>
              For questions about your privacy choices, write
              to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
