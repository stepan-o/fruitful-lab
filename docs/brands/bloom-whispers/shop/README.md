# Bloom Whispers digital shop

The hosted pilot uses Stripe test mode. The launch candidate supports the existing Canadian Stripe account and custom digital delivery. Etsy continues as a separate channel.

See the [Q4 shop handoff](q4-2026-handoff.md) for the owner’s December 7 decision, completed buyer tests, and outstanding launch checks.

## December 8 full-catalog release

The 23 approved listings join the original seven in the public grid, listing routes and sitemap when their IDs are in production’s `BLOOM_SHOP_PUBLISHED_PRODUCTS` build setting. Live checkout continues to use `BLOOM_SHOP_RELEASE_PRODUCTS`, the existing tax-inclusive USD prices and the existing private delivery files. The shop’s public assets contain only display images. A cancelled checkout returns the buyer to the corresponding listing.

Private object keys are scoped by product and file version. The production availability and checkout handlers check the matching objects before offering a Stripe session. Keep the storefront publication setting separate from checkout release.

## Moody Poppies checkout

BW-013 uses a one-time USD 4.89 inclusive price. Its v1 delivery has two objects in the private live bucket under `BW-013/v1/`: `MoodyPoppiesPrint.zip` and `Moody-Poppies-Printing-Guide.pdf`. The ZIP contains seven JPGs. Print JPG 4 at 8 × 10 inches or JPG 1 at 5 × 7 inches. Checkout is selected independently from public visibility through the release and publication lists. The earlier batch review below records the original hold.

## Private batch review, December 8, 2026

Build the four-listing review with `BLOOM_SHOP_LISTING_REVIEW=true` and both public shop flags off. This view shows the USD prices and disables purchases.

| Print | USD | Buyer package |
| --- | ---: | --- |
| Spider Lily (BW-034) | 4.49 | Six JPGs in two ZIPs plus the separate Spider Lily printing PDF. For 8 × 10, use the JPG marked 4x5 in the first ZIP. |
| Monarch (BW-036) | 4.49 | Six JPGs in two ZIPs. For 8 × 10, use `6_BW-MONARCH ON FLOWER (4000 x 5000 px).jpg` in `BW-MONARCHONFLOWER1.zip`. The separate Hellebore-named Etsy thank-you image is unverified and omitted from this proposed package. |
| Moody Poppies (BW-013) | 4.89 | Preview only. The Etsy-listed `DarkAcademiaPoppiesPoster.zip` and accompanying thank-you PDF still need verification. |

The private checkout rehearsal used the real Spider Lily and Monarch files with simulated Stripe, object storage and email. Each receipt showed USD 4.49 and streamed every original byte after following the generated email link. Each repeated payment event produced one email total. This batch has no hosted order or inbox verification.

After owner approval, stage each ready product's private files at the exact keys in `server/shop/catalog.mjs`. Configure one active, one-time USD 4.49 inclusive Stripe Price per print, with `bloom_product_id` metadata on the Price itself. Set the corresponding `BLOOM_SHOP_STRIPE_PRICE_BW034` and `BLOOM_SHOP_STRIPE_PRICE_BW036` bindings. The checkout Functions read the comma-separated `BLOOM_SHOP_RELEASE_PRODUCTS` selection. After verifying the hosted checkout sessions, set `BLOOM_SHOP_PUBLISHED_PRODUCTS` to the verified product IDs and rebuild to list them publicly. With empty selections, only the established 21-print set is available. Poppies has no purchase or fulfillment configuration. Preserve the existing account tax settings and verify the hosted price and private files before announcing the new listings.

## Test catalog and acceptance

Pilot: BW-030, the existing 21-print Dopamine Decor flower collection, six print
ratios. Copy and product identity come from the existing store working packet;
The sandbox bundle costs CAD 14.99. The live price is USD 14.99 including applicable tax. The product gallery includes all 13 still-image positions from the public Etsy listing.
The shop serves the previews and thumbnails itself. The download and size guides use
shop-specific instructions and verified frame sizes. The 21-design overview also
appears beside the gallery. The print-resolution files stay in private storage.

[Public bundle listing and gallery](https://www.etsy.com/ca/listing/4567685571/dopamine-decor-flower-print-set-of-21)

The catalog also includes the single Spider Lily Landscape Japandi print, BW-034, at a provisional CAD 5.49. The hero is the framed olive-brushstroke design on its [Etsy listing](https://www.etsy.com/ca/listing/4567536087/spider-lily-japandi-wall-art-red-flower). Its private artwork package contains six JPG print ratios in two ZIPs. New artwork orders include a separate PDF printing guide with direct-shop support instructions. Earlier v1 orders keep their original Etsy thank-you and printing card.

Two hosted Stripe sandbox purchases were verified in sample mode, one for BW-030 at CAD 14.99 and one for BW-034 at CAD 5.49. Each product has its own receipt and sample download. The private BW-034 artwork rehearsal is a separate check, described below.

The original pilot acceptance criteria required one actual Stripe sandbox purchase to create one paid order,
deliver the collection's six size ZIPs and two guides through a working
email link, and record a stable transaction ID. The Q4 handoff links the hosted evidence across Stripe, Cloudflare, R2, D1 and the email provider. Automated tests mock provider HTTP
responses, execute real SQLite migrations/queries, and do not establish account
configuration or real email deliverability.

## Runtime and boundaries

- Public Next static pages: `/shop/`, `/shop/dopamine-flower-print-set/`,
  `/shop/spider-lily-landscape-japandi/` and `/shop/order/`. The existing coming-soon `/shop` remains the default.
- Build flag: `NEXT_PUBLIC_BLOOM_SHOP_PILOT=true` shows both products in the catalog at `/shop`.
- Server flag: `BLOOM_SHOP_PILOT_ENABLED=true` enables shop Functions. Both
  flags default off; missing infrastructure disables checkout.
- `server/shop/` owns provider requests, payment validation, order persistence,
  fulfillment, private access and optional conversion validation.
- Six `/api/shop/*` Pages Functions import that implementation. Retain the
  existing app's MailerLite/Content HQ functions and settings.
- `BLOOM_SHOP_DB` is a dedicated D1 database. Its migrations live in
  `apps/bloom-whispers/migrations/`.
- `BLOOM_SHOP_FILES`: a **private** R2 bucket; do not enable r2.dev or a public
  custom domain for purchased master files. Download responses stream through
  authenticated Functions, bypass public caches, and check revocation each time.
- Resend sends transactional access emails. This is separate from marketing
  opt-in and the existing MailerLite signup integration.

The pilot accepts only matching sandbox keys, sessions and payment notifications. The app uses the Stripe REST API with a pinned version.

## Prepare the 21-print launch

For an owner review, build with `NEXT_PUBLIC_BLOOM_SHOP_LIVE=true` and keep the server checkout disabled. This presents only BW-030. The default public build serves the waitlist. The pilot continues to support both test products.

For internal planning, earmark CAD 2.07 per paid, unrefunded set while the Canadian and Mexican registrations are being reviewed. At a 16% inclusive rate, CAD 14.99 consists of CAD 12.92 in sales and CAD 2.07 in tax before processing fees. The reserve is a budgeting amount. Use the tax Stripe actually calculates for receipts and transaction reporting, including zero where applicable.

For the separately approved opening on `https://bloomwhispers.com`:

- Set the live storefront build flag and `BLOOM_SHOP_LIVE_ENABLED=true` in the public project's production environment. Keep the pilot flags off there. The live server requires the canonical host and matching live Stripe credentials and signatures.
- Bind a production orders database with the shop migrations and private storage with the six BW-030/v2 archives and two guides. Configure the production access secret, verified Resend sender and reply address. The live path always serves the full artwork.
- “Dopamine Decor Gallery Wall — Set of 21” uses the one-time USD 14.99 inclusive price in `server/shop/providers.mjs` for cart and direct purchases. Its Stripe Price metadata must include `bloom_product_id=BW-030`. Only `BLOOM_SHOP_STRIPE_PRICE_BW030_USD` overrides this live price. Keep the original `BLOOM_SHOP_STRIPE_PRICE_BW030` binding for the CAD sandbox and earlier deployments. Older orders use the price ID and amount saved at checkout. Set the live key and the signing secret for `https://bloomwhispers.com/api/shop/webhook` through the hosting secret editor. Use the five event types listed below.
- Confirm the seller's applicable registrations and effective dates before opening checkout. Set `BLOOM_SHOP_AUTOMATIC_TAX` to the confirmed choice. If collection applies, configure the relevant registrations and verify the artwork's product tax code in Stripe.
- Configure the production Google measurement ID and server secret. Consenting live orders go to Google's reporting endpoint. Test purchases stay on the validation endpoint. Match the first eligible paid order's transaction ID, currency and pre-tax amount to Google Analytics. Live Pinterest conversion reporting is outside this release.

## Connect a dedicated test preview

1. Create/configure a Cloudflare Pages **preview** from `apps/bloom-whispers`,
   build `npm run build`, output `out`. Add the two flags only to that preview.
   `wrangler.shop.example.jsonc` illustrates the bindings. Keep all existing
   site settings if using the existing Pages project. Replace the example
   database ID; do not deploy the template literally.
2. Bind the dedicated D1 database and apply its migrations in order through
   `0002_shop_files_version.sql` before deploying the updated Functions.
   Configure private R2 and a verified Resend sender.
3. In the existing Canadian Stripe account's test environment, create a
   one-time CAD 14.99 price for BW-030. For a tax rehearsal, use an explicitly inclusive price so the total stays at CAD 14.99. Set its `price_*` ID in
   `BLOOM_SHOP_STRIPE_PRICE_BW030`. The server retrieves and verifies it before
   opening checkout. For Spider Lily, Stripe test Checkout receives the price and product identity from the server catalog; the server verifies the returned line item and saves its exact Stripe price ID on the order. Browser price/currency/quantity/redirect input is ignored.
4. Configure `STRIPE_SECRET_KEY` using a test key and register
   `https://PREVIEW-HOST/api/shop/webhook` for:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`,
   and `charge.refunded`. Set `STRIPE_WEBHOOK_SECRET` to that endpoint’s `whsec_*` signing secret.
5. Set `BLOOM_SHOP_ORIGIN` to the preview's exact HTTPS origin,
   `BLOOM_SHOP_ACCESS_SECRET` to at least 32 random characters,
   `RESEND_API_KEY`, `BLOOM_SHOP_EMAIL_FROM`, and a monitored
   `BLOOM_SHOP_SUPPORT_EMAIL`. Configure secrets directly in the hosting
   dashboard; do not paste them into chat, Git, public build variables or logs.
6. For delivery testing, set `BLOOM_SHOP_SAMPLE_FILES=true` and upload
   `commerce-fixtures/delivery-test.txt` to `pilot/v1/delivery-test.txt` in
   the private bucket. Upload the separate 128-byte `commerce-fixtures/spider-lily-test.txt`
   to `BW-034/sample/spider-lily-test.txt`. The product recorded on each paid order
   determines its receipt, delivery email and eligible files. Both fixtures are outside `public`.
7. Upload the eight approved files to the private bucket under `BW-030/v2/`.
   Each ZIP contains the same 21 designs at the indicated frame size. Keep a
   SHA-256 for each approved file and verify the uploaded bytes against it.
   The v2 manifest also enforces the exact byte count on each download.

   | Size or guide | Filename under `BW-030/v2/` |
   | --- | --- |
   | 2 × 3 | `prints-2x3.zip` |
   | 3 × 4 | `prints-3x4.zip` |
   | 4 × 5 | `prints-4x5.zip` |
   | 5 × 7 | `prints-5x7.zip` |
   | 11 × 14 | `prints-11x14.zip` |
   | ISO A series | `prints-iso.zip` |
   | Size guide | `size-guide.pdf` |
   | Printing guide | `printing-guide.pdf` |

8. Stage the three original Spider Lily files in the same private bucket under `BW-034/v1/`. Verify the uploaded files against the originals. The receipt gives the archives descriptive names identifying their ratios.

   | Contents | Object filename under `BW-034/v1/` | Bytes |
   | --- | --- | ---: |
   | 2:3, 4:5, ISO A-series JPGs | `BW-WHITESPIDERLILYJPG1.zip` | 17,453,160 |
   | 3:4, 5:7, 11:14 JPGs | `BW-WHITESPIDERLILYJPG2.zip` | 17,226,959 |
   | Thank-you and printing card | `BW-WHITESPIDERLILY_THANKYOU.jpg` | 2,672,023 |

9. For Spider Lily v2, keep serving the same two ZIP objects from `BW-034/v1/` and stage the direct-shop PDF at `BW-034/v2/white-spider-lily-printing-guide.pdf` (51,292 bytes, SHA-256 `35862366f40f058b275958c9e458dc7a7c3c3d185c2df637e4fa4983e0a3c739`). Retain the original JPG guide for earlier purchases.

An order keeps its assigned file set. Legacy sample orders retain
`pilot/v1/delivery-test.txt`. Legacy artwork orders retain the combined
`BW-030/v1/print-files.zip` and both PDFs under `BW-030/v1/`. Keep these
original objects available to existing buyers. Keep `BLOOM_SHOP_SAMPLE_FILES=true` for ordinary hosted pilot orders. An explicit `false` selects the purchased product’s current artwork package (v2 for either product). Checkout checks that the product's private files exist at their expected sizes.

### Rehearse one private artwork order

1. Keep `BLOOM_SHOP_SAMPLE_FILES=true`. Start one checkout on the test preview
   using the owner's test inbox. Before paying, verify its `cs_test_…` session
   in the Canadian Stripe sandbox and match its client reference to the exact
   D1 order ID. Confirm the selected product and subtotal, either BW-030 at CAD 14.99 or BW-034 at CAD 5.49.
2. In the preview D1 database, grant artwork access only to that pending owner order. Use the matching pair (`BW-030`, `v2`) or (`BW-034`, `v2`). Substitute the verified identifiers and check that exactly one row changed.

   ```sql
   UPDATE shop_orders SET files_version = '<artwork version>'
   WHERE id = '<verified order ID>' AND stripe_session_id = '<verified cs_test_ ID>'
     AND product_id = '<verified product ID>' AND files_version = 'sample'
     AND status = 'pending' AND access_expires_at > unixepoch();
   ```

3. Complete that same checkout with a Stripe test card. Confirm one paid D1
   order and one access email in the owner's inbox. Open the receipt from the email and verify its product name and price. For BW-030, check all six ZIPs and both PDFs against the originals. Each ZIP contains 21 JPGs. For BW-034, check both ZIPs against the originals and the direct-shop PDF against its SHA-256 above. Confirm the three ratios listed for each ZIP. Check that the receipt only offers files for the selected product, unauthenticated downloads are denied, and ordinary test receipts still offer the product-specific sample.
4. Replay the same Stripe event and verify one order and one sent email.
   After the download checks, a full sandbox refund should close access for
   that order. Keep the preview in sample mode throughout.

### Check the hosted files over a slow connection

Open the paid v2 receipt on `bloom-whispers-shop-pilot.pages.dev`. Once the
receipt shows the six frame sizes and its address ends in `?order=…`, append
`&check=downloads` to that address and load it. The extra parameter disappears
after loading. The private check uses the receipt's existing session.

Compare the displayed SHA-256 values with the same bytes from the approved files.
The check reads the first 4 KiB and last 32 KiB of each ZIP and all bytes of both
PDFs. It verifies the file length, exact partial responses and matching version
across requests. A complete ZIP hash still requires reading every byte of that ZIP.

## Payment, access and recovery contracts

- Checkout is a same-origin JSON POST with a capped body and six attempts per
  client/minute. A secret-keyed minute digest rate-limits attempts without
  persisting the raw client IP; expired buckets are cleaned on later attempts.
- Webhooks verify HMAC against the exact raw body, accept rotating signatures,
  and enforce a five-minute timestamp tolerance. The session is re-fetched from
  Stripe; its price, item, quantity, currency, amount, order reference, email,
  payment status and test mode must match the server order.
- An unpaid checkout or return-page visit cannot grant access. Signed unpaid
  events wait for later payment success. Expiration/failure updates only pending
  orders. Other checkout products in the same account are ignored.
- One order per Checkout Session. Deliveries use a persistent outbox, atomic
  leases and stable Resend idempotency keys. Stripe retries a 503 if a delivery
  fails; retries do not repeat successfully completed deliveries or charge again.
- Email-provider acceptance is recorded; inbox delivery still needs real testing.
  Resend's idempotency window is finite: a crash after provider acceptance but
  before saving completion can resend after that window. This is not an absolute
  exactly-once email guarantee. Retry pending delivery via Stripe's event resend
  or the authenticated receipt's retry button; scheduled retries are not added.
- Access tokens expire 30 days after checkout creation. Tokens enter the return
  page only in the URL fragment, then are removed from the address bar. The
  authenticated order endpoint exchanges them for a Secure, HttpOnly,
  SameSite=Strict cookie lasting 30 minutes. Tokens are not stored in browser
  storage, analytics payloads, API URLs, HTML, or logs. Reopen the original email
  link when the cookie expires. After 30 days, contact support; an administrative
  renewal interface is future work.
- The private receipt is noindex/no-store/no-referrer, suppresses page/session
  tracking, and applies a same-origin CSP. File responses are private/no-store.
- Full refunds revoke download access; partial refunds retain it. Refund amounts
  are monotonic and remembered even before the completion webhook, so older
  payment events cannot reinstate a refunded order. Payment-dispute workflows,
  marketing refund adjustments, and an admin order console remain future work.

## Measurement and tax

Purchase-measurement consent defaults off. Declining it does not block checkout;
the server discards click/source identifiers and sends no purchase event to ad
platforms. With consent, bounded product-landing UTMs, Google click IDs, Pinterest
click ID and available GA client/session IDs are stored with the order. Broad
sitewide first-touch attribution is not added in this milestone.

Optional server settings:

| Settings | Test behavior |
| --- | --- |
| `BLOOM_SHOP_GA_MEASUREMENT_ID`, `BLOOM_SHOP_GA_API_SECRET` | Validate a GA4 purchase using the debug Measurement Protocol endpoint; **not** reported revenue |
| `BLOOM_SHOP_PINTEREST_AD_ACCOUNT_ID`, `BLOOM_SHOP_PINTEREST_TOKEN` | Send a Pinterest Conversions API **test** event |

Transaction/event IDs are the internal order ID. Browser return visits do not
emit another purchase; email is hashed for Pinterest and never sent to GA.
Google Ads linking/import, analytics refunds/adjustments,
matching quality and consent behavior across the whole site need live-readiness
review. The existing public site's page tags predate this pilot and have not
been redesigned as a sitewide consent system.

Automatic tax is off for the initial test. `BLOOM_SHOP_AUTOMATIC_TAX=true` enables
Stripe's test calculation only after tax settings/registrations are configured.
Direct Stripe payments do not transfer seller tax responsibilities. Seller
country, sales currency, taxes, policy copy, personal-use license, support and
final artwork must be reviewed before a separately authorized live launch.

## Verification

Run from `apps/bloom-whispers`:

```sh
npm run lint
npm run ci:test
npm run build
```

The native commerce tests require Node 20+ and Python 3's standard SQLite module.
No third-party test database or live credentials are needed. They exercise the
real SQL schema with mocked Stripe/email/conversion HTTP responses.

Original pilot evidence (before the v2 migration): lint passes; 13 DOM/unit tests and 20 commerce
integration tests pass. A 78-route static export with the pilot build flag
passes, including TypeScript, using the owner's cached **real Latin font
binaries/CSS** through Next's test response hook. The normal build cannot fetch
Google Fonts because this session's network cannot resolve the host. No font
mock/hook is committed. A local preview bind was attempted after the owner's
permission but blocked by the managed runtime (`Operation not permitted`).
The original pilot used a 1.98 MB shop illustration. The product description shows the gallery wall and full collection overview before checkout.
Shoppers can browse the other photos with thumbnails, arrow buttons, or the keyboard.
Field Core Web Vitals and final visual approval are separate launch checks.

Hosted v2 acceptance checklist:

- Correct Stripe test price and mode; successful test checkout and confirmation.
- Correct files through private R2/D1/Functions, with no unauthenticated access.
- Verified sender's receipt email, successful download, and delivery recovery.
- Replayed webhook produces no duplicate delivery; full refund closes access.
- Optional GA4 debug and Pinterest test-event diagnostics.
- Desktop/phone, keyboard/touch, reduced-motion, and loading review.

References checked during implementation: Stripe Checkout fulfillment and webhook
signature documentation; Cloudflare Pages bindings and D1 prepared statements;
Resend Send Email; GA4 Measurement Protocol purchase events; Pinterest Conversions
API. The original sandbox implementation used test credentials. The December 7 handoff records the subsequent live-price setup and the outstanding public checkout approval.

## Campaigns and consented purchases

The shop carries only allowlisted campaign and click parameters from the grid into a listing. The original landing visit and a directly linked product both work. The public site remembers analytics and advertising preferences for up to 180 days. Both checkout paths read the first-party settings cookie at order creation. With no choice or essential-only, no purchase is sent to either platform. GA4 and Clarity follow analytics. Pinterest follows advertising and honors Global Privacy Control. Earlier Google-only consent remains Google-only. The private receipt URL never includes campaign IDs and is excluded from the website tags.

Production uses the Google web stream plus an encrypted Measurement Protocol secret and the Bloom Whispers Pinterest advertiser plus an encrypted Conversions API token. The saved advertising choice enables the Pinterest website tag on the public grid or product page. No checkout checkbox is shown. Confirmed payments are reported from the Stripe webhook, using one durable delivery record per platform and a stable order ID for retries. Google reports merchandise revenue excluding tax and a separate tax field. Pinterest reports the amount paid including tax. Production purchases use USD.

The optional build verification runs only when BLOOM_SHOP_CAMPAIGN_QA_RUN contains a test UUID. It replays the signed payment callback twice against an isolated local test database. It never contacts Stripe or the email provider. It validates the purchase on Google's validation endpoint and sends Pinterest only a test event. If a separate BLOOM_SHOP_QA_GA_MEASUREMENT_ID and encrypted BLOOM_SHOP_QA_GA_API_SECRET are supplied, the same purchase goes to that QA property for counting. Production Google revenue cannot be the test destination. Remove the run setting and temporary QA bindings when the check finishes.

### Regional Pinterest reporting for paid ad referrals

The December 10 U.S. rollout covers ordinary botanical print purchases with a Pinterest click ID or explicitly paid Pinterest campaign parameters. The default path sends only the order ID, USD amount, currency, hashed email, and available Pinterest click ID. It uses the generic shop URL. It sends no item details, browser tag, GA4 event or Clarity data. A paid order and a Pinterest ad attribution are different outcomes. Pinterest applies its own matching and attribution window.

The initial U.S. markets are California, Colorado, Delaware, Iowa, Indiana, Kentucky, Minnesota, Montana, Nebraska, New Hampshire, New Jersey, Oregon, Rhode Island, Tennessee, Texas, Utah and Virginia. These states have reviewed opt-out frameworks for ordinary adult purchases. This is a rollout list, not a conclusion that every other state requires opt-in. We rely on the Canadian operator's prominent advance notice, a one-click immediate opt-out, purpose and data minimization, and existing user choices. This design is for a general-audience print shop. Never use this path for known children, sensitive products or sensitive audience segments. Reassess before changing the catalog or campaign audience. Do not target minors.

The regional rule comes from Cloudflare's request metadata and is checked again on checkout. The payment notification checks the billing country and state. Both must be in the reviewed markets. No raw IP, billing address or geographic coordinates are copied into measurement. A visitor must have received the new notice. Missing geography, a missing notice, an unreviewed market, unavailable cookies and Global Privacy Control all prevent default reporting. A saved refusal takes priority. A separate opt-out flag outlasts ordinary cookie choices. Before reporting, an eligible Pinterest referral may be saved on the browser for up to seven days. The server never treats an ignored banner as consent and never reprocesses earlier orders.

A random, short-lived, first-party, HTTP-only cookie allows the same browser to cancel its outstanding Pinterest reports. Its digest is stored with the eligible order. It is never provided to a vendor. Payment and delivery emails work in all cases. Refund or repeat notifications do not create an extra purchase event.

Regional references reviewed December 10, 2026 include [Pinterest Ad Data Terms](https://policy.pinterest.com/en/ad-data-terms), [Pinterest Conversions API data requirements](https://developer.pinterest.com/docs/track-conversions/track-conversions-in-the-api/), [the U.S. state privacy law comparison](https://fpf.org/wp-content/uploads/2026/12/FPF-2026-Anatomy-of-a-State-Comprehensive-Privacy-Law-Report-R2.pdf), [California consumer rights](https://oag.ca.gov/privacy/ccpa), [Colorado privacy rights](https://coag.gov/resources/colorado-privacy-act/), [Canada's privacy commissioner's guidance](https://www.priv.gc.ca/en/privacy-topics/technology/online-privacy-tracking-cookies/tracking-and-ads/gl_ba_1112/) and [Cloudflare request geography](https://developers.cloudflare.com/workers/runtime-apis/request/).

To verify the integration on a production release, the merge commit can include the standalone trailer `Verify-Pinterest-Test: regional-purchase`. The production build then runs synthetic Colorado/Texas-eligible and blocked examples against an isolated order database. It uses only Pinterest's Test Events endpoint and never charges Stripe, sends email, or touches the production revenue metrics. A rejected test prevents that release from going live.
