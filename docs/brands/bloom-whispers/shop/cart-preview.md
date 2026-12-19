# Bloom Whispers shop cart

All 30 public listings offer the cart and their approved tax-inclusive USD prices. The original single-item checkout remains available under “Buy this item separately” on each live listing.

## Production switch and rollback

The production Cloudflare Pages project is `bloom-whispers` on branch `codex/bloom-whispers-design-pass`. The public deployment uses `NEXT_PUBLIC_BLOOM_SHOP_CART=true` and `BLOOM_SHOP_CART_ENABLED=true`. Live D1 migration 0003 adds a nullable column without changing earlier orders. To restore direct buy as the primary action, set the public cart flag to false and rebuild. Keep the server code that processes carts and their paid receipts deployed so earlier customers can still receive their files.

## Review build

Set `NEXT_PUBLIC_BLOOM_SHOP_CART=true` and `BLOOM_SHOP_LISTING_REVIEW=true`, with the live and pilot storefront flags off. The static export includes all 30 review pages. The cart opens in a side panel on desktop and a bottom sheet on phones. Product IDs are stored on the device. Each digital item can appear once. Closing the panel, going back to the shop and reloading preserve the selection.

## Order contract

Cart submissions send product IDs and optional consent to the checkout endpoint. The server selects eligible prices and pins each file version. Enable `BLOOM_SHOP_CART_ENABLED=true` only in the intended environment. Apply `0003_shop_cart.sql` there before accepting cart orders. A payment uses one Stripe Checkout Session with quantity one for each item. The receipt stores the line items separately from the historical single-product receipt fields. All line items must match the paid Stripe session, including pagination, before delivery. A signed email link opens one receipt with files grouped by product. Individual download requests check ownership of that product and file. Earlier receipts continue using their original format.

Repeat notifications use the existing per-order delivery records. Consented Google and Pinterest events share one order ID and carry all purchased items. Google excludes tax from the purchase value. Pinterest reports the amount paid. Enabling the cart does not change the account, pricing, tax registrations, or payment processor.

## Campaigns on a saved cart

The public site asks once in Cookie settings and remembers choices for up to 180 days. Both cart and single-item checkout use this browser’s current preferences. Tagged shop visits can retain permitted campaign details for seven days. Analytics and Pinterest advertising choices are independent. In reviewed U.S. markets, ignoring the disclosed regional notice can report only a paid Pinterest ad referral. Essential only and Global Privacy Control block it. See the [regional rules](README.md#regional-pinterest-reporting-for-paid-ad-referrals). Clearing the cart or withdrawing a previously enabled choice clears its saved campaign.

The Pinterest tag measures the actual page being viewed. The grid has no product ID. Listings send only their own ID. Only the signed payment webhook sends a paid conversion, once per eligible platform and order. Stripe payment and email delivery remain independent of measurement.

## Payment page appearance

The cart and “Buy this item separately” send the same Bloom Whispers name, logo, cream background, deep-green button and rounded corners when creating a Stripe Checkout Session. Only these session creation requests use the Clover API version. Price lookups and payment verification keep the existing Acacia version. Fruitful Lab and the shared Stripe account retain their existing branding, receipt settings, bank statement descriptors and payouts.

## Verification

The browser check adds and removes each of the 30 listings on desktop and touch-phone emulation, reopens the saved cart, checks duplicate prevention and confirms the mixed total. The single order is Moody Poppies (USD 4.89). The mixed order adds Hellebore Botanical Print (USD 9.38 in total). The integration tests replay a signed payment notification, open the email receipt, verify each authorized download, reject an unrelated product and check the per-platform purchase payload. Set `BLOOM_CART_POPPIES_FILES` and `BLOOM_CART_HELLEBORE_FILES` to the approved original buyer-file directories to check the actual bytes.

The hosted Stripe sandbox uses separate order tables and sample-only downloads to protect the print masters. The owner preview is separate from production.
