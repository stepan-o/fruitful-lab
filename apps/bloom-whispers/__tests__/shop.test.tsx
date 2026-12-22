import { saveChoices } from "@/lib/shop/cookies";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ShopPage from "@/app/shop/page";
import { generateStaticParams, generateMetadata } from "@/app/shop/[slug]/page";
import { products, getProductById } from "@/lib/shop/catalog.mjs";
import { storefrontProducts } from "@/lib/shop/storefront";
import { ShopCart } from "@/components/shop/Cart";
import { reviewProducts } from "@/lib/shop/review-products.mjs";
import { CheckoutButton } from "@/components/shop/CheckoutButton";
import { OrderDownloads } from "@/components/shop/OrderDownloads";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { ProductPage } from "@/components/shop/ProductPage";

function reply(ok: boolean, data: object) { return { ok, json: async () => data } as Response; }
const originalFetch = global.fetch;
const cartFlag = process.env.NEXT_PUBLIC_BLOOM_SHOP_CART;
const releaseIds = process.env.BLOOM_SHOP_PUBLISHED_PRODUCTS;
const pilotFlag = process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT;
const liveFlag = process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE;
const reviewFlag = process.env.BLOOM_SHOP_LISTING_REVIEW;
beforeEach(() => { window.history.replaceState(null, "", "/shop/dopamine-flower-print-set/"); });
afterEach(() => {
  document.cookie="bw_cookie_choices=; Path=/; Max-Age=0"; localStorage.removeItem("bw-shop-cart-campaign-v1");
  global.fetch = originalFetch;
  if (cartFlag === undefined) delete process.env.NEXT_PUBLIC_BLOOM_SHOP_CART; else process.env.NEXT_PUBLIC_BLOOM_SHOP_CART = cartFlag;
  if (releaseIds === undefined) delete process.env.BLOOM_SHOP_PUBLISHED_PRODUCTS;
  else process.env.BLOOM_SHOP_PUBLISHED_PRODUCTS = releaseIds;
  if (reviewFlag === undefined) delete process.env.BLOOM_SHOP_LISTING_REVIEW;
  else process.env.BLOOM_SHOP_LISTING_REVIEW = reviewFlag;
  if (pilotFlag === undefined) delete process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT;
  else process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = pilotFlag;
  if (liveFlag === undefined) delete process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE;
  else process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = liveFlag;
  jest.restoreAllMocks();
});

it("lists each product with its price and its own statically exported route", async () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "true";
  render(<ShopPage />);
  const links = within(screen.getByRole("list", { name: "Printable wall art" })).getAllByRole("link");
  expect(links).toHaveLength(2);
  expect(generateStaticParams()).toEqual(products.map(({ slug }) => ({ slug })));
  for (const product of products) {
    const link = screen.getByRole("heading", { name: product.name }).closest("a");
    expect(link?.getAttribute("href")?.replace(/\/$/, "")).toBe(`/shop/${product.slug}`);
    expect(link).toHaveTextContent(product.id === "BW-034" ? "CAD 5.49" : "CAD 14.99");
    const metadata = await generateMetadata({ params: Promise.resolve({ slug: product.slug }) });
    expect(metadata.title).toBe(product.title);
    expect(metadata.alternates?.canonical).toBe(`/shop/${product.slug}/`);
  }
});

it("offers the two closed listing previews only in an explicit review build", async () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "false";
  delete process.env.BLOOM_SHOP_LISTING_REVIEW;
  for (const item of reviewProducts) {
    expect(generateStaticParams()).not.toContainEqual({ slug: item.slug });
    expect(getProductById(item.id)).toBeUndefined();
  }
  process.env.BLOOM_SHOP_LISTING_REVIEW = "true";
  for (const item of reviewProducts) {
    expect(generateStaticParams()).toContainEqual({ slug: item.slug });
    expect((await generateMetadata({ params: Promise.resolve({ slug: item.slug }) })).robots)
      .toEqual({ index: false, follow: false });
    const { unmount } = render(<ProductPage product={item} />);
    expect(screen.getByRole("button", { name: "Buy the print" })).toBeDisabled();
    expect(screen.getByText("Sizes & printing").closest("details")?.previousElementSibling)
      .toBe(screen.getByText("What’s included").closest("details"));
    unmount();
  }
  for (const flag of ["NEXT_PUBLIC_BLOOM_SHOP_PILOT", "NEXT_PUBLIC_BLOOM_SHOP_LIVE"]) {
    process.env[flag] = "true";
    for (const item of reviewProducts) expect(generateStaticParams()).not.toContainEqual({ slug: item.slug });
    process.env[flag] = "false";
  }
});

it("lists only the approved collection at its selling price in the live storefront", async () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "true";
  render(<ShopPage />);
  const links = within(screen.getByRole("list", { name: "Printable wall art" })).getAllByRole("link");
  expect(links).toHaveLength(1);
  expect(links[0]).toHaveTextContent("USD 14.99");
  expect(links[0]).toHaveTextContent("Dopamine Decor Gallery Wall — Set of 21");
  await expect(generateMetadata({ params: Promise.resolve({ slug: "dopamine-flower-print-set" }) })).resolves.toMatchObject({
    title: "Dopamine Decor Gallery Wall — Set of 21",
    description: expect.stringContaining("21 coordinating flower illustrations and playful quotes"),
    alternates: { canonical: "/shop/dopamine-flower-print-set/" },
  });
  expect(generateStaticParams()).toEqual([{ slug: "dopamine-flower-print-set" }]);
  await expect(generateMetadata({ params: Promise.resolve({ slug: "spider-lily-landscape-japandi" }) })).rejects.toThrow();
});

it("leaves the waitlist in place when both storefront modes are selected", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "true";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "true";
  render(<ShopPage />);
  expect(screen.getByRole("heading", { name: "Something beautiful is growing" })).toBeInTheDocument();
});

it.each([
  { mode: "test", sampleFiles: false },
  { mode: "live", sampleFiles: true },
])("keeps live checkout closed for an incompatible availability response, $mode / sample $sampleFiles", async (availability) => {
  global.fetch = jest.fn().mockResolvedValue(reply(true, { ok: true, productId: "BW-030", ...availability }));
  render(<CheckoutButton productId="BW-030" mode="live" />);
  expect(await screen.findByRole("button", { name: "Coming soon" })).toBeDisabled();
});

it("opens a paid checkout only in live mode with the approved files and optional Google and Pinterest consent", async () => {
  window.history.replaceState(null, "", "/shop/dopamine-flower-print-set/?epik=pilot-click&utm_source=pinterest");
  const fetchMock = jest.fn()
    .mockResolvedValueOnce(reply(true, { ok: true, mode: "live", sampleFiles: false, productId: "BW-030" }))
    .mockResolvedValueOnce(reply(true, { ok: true, mode: "test", url: "https://checkout.stripe.com/test" }));
  global.fetch = fetchMock;
  render(<CheckoutButton productId="BW-030" mode="live" />);
  const button = await screen.findByRole("button", { name: "Buy digital download →" });
  expect(screen.queryByRole("checkbox")).toBeNull();
  saveChoices(true,true);
  fireEvent.click(button);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("We couldn't open checkout."));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
    productId: "BW-030", measurementVersion: "shop-cookies-v3", attribution: { utm_source: "pinterest", epik: "pilot-click" },
  });
});

it("shows the actual paid total on a live receipt", async () => {
  window.history.replaceState(null, "", "/shop/order/#access=test-receipt");
  global.fetch = jest.fn().mockResolvedValue(reply(true, {
    ok: true, orderId: "order123", status: "paid", mode: "live", title: "Collection",
    amount: 1499, currency: "cad", emailSent: true, sampleFiles: false, filesVersion: "v2", files: [],
  }));
  render(<OrderDownloads />);
  expect(await screen.findByText(/Amount paid · CAD 14.99/)).toBeInTheDocument();
  expect(screen.queryByText(/No money charged/)).not.toBeInTheDocument();
});

it("keeps the shop waitlist when the pilot is disabled", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  render(<ShopPage />);
  expect(screen.getByRole("heading", { name: "Something beautiful is growing" })).toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "Printable wall art" })).not.toBeInTheDocument();
  expect(generateStaticParams()).toEqual([{ slug: "dopamine-flower-print-set" }]);
});

it("gives Spider Lily its own artwork and file guidance in the shared listing", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "true";
  const product = getProductById("BW-034")!;
  render(<ProductPage product={product} />);
  const listing = within(screen.getByRole("region", { name: product.name }));
  expect(listing.getByRole("img")).toHaveAttribute("src", product.photos[0].src);
  const gallery = listing.getByRole("region", { name: "Product photos and video" });
  fireEvent.click(within(gallery).getByRole("button", { name: /^Video 2:/ }));
  expect(gallery.querySelector("video[controls][playsinline]")).toHaveAttribute("preload", "none");
  expect(gallery.querySelector("video")).toHaveAttribute("src", product.listing.video.src);
  fireEvent.click(within(gallery).getByRole("button", { name: /^Photo 3:/ }));
  expect(within(gallery).getByRole("img")).toHaveAttribute("src", "/assets/shop/bw034-gallery-wall.webp");
  expect(listing.getByText("CAD 5.49")).toBeInTheDocument();
  expect(listing.getByText("Provisional preview price")).toBeInTheDocument();
  expect(listing.getByRole("button", { name: "Buy the print" })).toBeDisabled();
  expect(listing.getByText(/One Spider Lily design in six JPG versions/)).toHaveTextContent("two ZIP files, plus a PDF printing guide");
  const included = listing.getByText("What’s included").closest("details")!;
  const sizes = listing.getByText("Sizes & printing").closest("details")!;
  const download = listing.getByText("How to download").closest("details")!;
  expect(included).toHaveAttribute("open");
  expect(sizes).not.toHaveAttribute("open");
  expect(included.nextElementSibling).toBe(sizes);
  expect(sizes.nextElementSibling).toBe(download);
  expect(within(sizes).getByText(/8 × 10 inch frame/)).toHaveTextContent("2:3, 4:5 and ISO A-series (ZIP)");
  expect(sizes).toHaveTextContent("4x5");
  expect(sizes).toHaveTextContent("iso-a-series");
  expect(listing.queryByText(/all 21/i)).not.toBeInTheDocument();
});

it("opens the 21-print listing with the full collection and groups purchase and delivery details", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "false";
  render(<ProductPage product={getProductById("BW-030")!} />);
  const listing = within(screen.getByRole("region", { name: "Dopamine Decor Gallery Wall — Set of 21" }));
  const gallery = listing.getByRole("region", { name: "Product photos and video" });
  const view = within(gallery);
  expect(view.getByRole("img")).toHaveAttribute("src", "/assets/shop/bw030-all-21.webp");
  expect(screen.getAllByAltText(/All 21 designs in a grid/)).toHaveLength(1);
  const thumbnails = within(view.getByRole("group", { name: "Choose a photo or video" }));
  const choices = thumbnails.getAllByRole("button");
  expect(choices).toHaveLength(14);
  expect(gallery.innerHTML).not.toMatch(/etsy-listing|BLOOM50|Etsy-only|thumb-etsy-video/);
  fireEvent.click(view.getByRole("button", { name: "Previous gallery item" }));
  expect(view.getByRole("status")).toHaveTextContent("Photo 14 of 14");
  fireEvent.click(view.getByRole("button", { name: "Next gallery item" }));
  fireEvent.click(view.getByRole("button", { name: /See it in a room/ }));
  expect(view.getByRole("img")).toHaveAttribute("src", "/assets/shop/bw030-gallery-wall.webp");
  choices.forEach((choice, index) => {
    fireEvent.click(choice);
    const medium = index === 2 ? "Video" : "Photo";
    expect(view.getByRole("status")).toHaveTextContent(`${medium} ${index + 1} of 14`);
    if (index === 2) {
      expect(gallery.querySelector("video[controls][playsinline]")).toHaveAttribute("src", "/assets/shop/bw030-gallery/etsy-artwork.mp4");
    }
    if (index === 1) expect(view.getByRole("img")).toHaveAttribute("src", "/assets/shop/bw030-gallery-wall.webp");
    expect(choice).toHaveAttribute("aria-current", "true");
  });
  expect(listing.getByText(/No physical items/)).toBeInTheDocument();
  expect(listing.getByText(/Open the print size guide/)).toHaveAttribute("href", "/assets/shop/bw030-gallery/size-guide.webp");
  expect(gallery.compareDocumentPosition(listing.getByRole("heading", { level: 1 })))
    .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(listing.getByText("CAD 14.99")).toBeInTheDocument();
  expect(listing.getByRole("button", { name: "Buy the print set" })).toBeDisabled();
  expect(listing.getByText("What’s included").closest("details")).toHaveAttribute("open");
  expect(listing.getByText("Create your own colorful gallery wall with 21 coordinating flower illustrations and playful quotes.")).toBeInTheDocument();
  const included = within(listing.getByText("What’s included").closest("details")!);
  expect(included.getAllByRole("listitem").map(item => item.textContent)).toEqual([
    "21 individual art designs", "Six printing ratios", "126 JPG files", "Sizing and printing guides", "Instant digital download",
  ]);
  expect(listing.getByText(/Each of the six ZIP files contains all 21 designs/)).toBeInTheDocument();
  expect(listing.getByText(/link stays valid for 30 days/)).toBeInTheDocument();
});

it("lets shoppers see every gallery photo with the buttons or keyboard", () => {
  const photos = ["Gallery wall", "Flower detail", "Print sizes"].map((alt, index) => ({
    src: `/photo-${index}.webp`, thumbnail: `/thumb-${index}.webp`, alt,
  }));
  render(<ProductGallery photos={photos} />);
  const thumbnails = within(screen.getByRole("group", { name: "Choose a photo" }));
  const first = thumbnails.getByRole("button", { name: "Photo 1: Gallery wall" });
  const middle = thumbnails.getByRole("button", { name: "Photo 2: Flower detail" });
  const last = thumbnails.getByRole("button", { name: "Photo 3: Print sizes" });
  expect(first).toHaveAttribute("aria-current", "true");
  expect(screen.getByRole("status")).toHaveTextContent("Photo 1 of 3");

  fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
  expect(screen.getByRole("img", { name: "Print sizes" })).toHaveAttribute("src", photos[2].src);
  fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
  expect(first).toHaveAttribute("aria-current", "true");
  fireEvent.click(middle);
  expect(screen.getByRole("status")).toHaveTextContent("Photo 2 of 3");
  expect(screen.getByRole("img", { name: "Flower detail" })).toHaveAttribute("src", photos[1].src);

  fireEvent.keyDown(middle, { key: "End" });
  expect(last).toHaveFocus();
  fireEvent.keyDown(last, { key: "Home" });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: "ArrowLeft" });
  expect(last).toHaveAttribute("aria-current", "true");
  fireEvent.keyDown(last, { key: "ArrowRight" });
  expect(first).toHaveFocus();
  expect(first).toHaveAttribute("aria-current", "true");
});

it("keeps checkout disabled when required setup is unavailable", async () => {
  global.fetch = jest.fn().mockResolvedValue(reply(false, { message: "Checkout is being prepared." }));
  render(<CheckoutButton productId="BW-030" />);
  expect(await screen.findByRole("button", { name: "Coming soon" })).toBeDisabled();
  expect(screen.getByRole("status")).toHaveTextContent("Checkout is being prepared.");
});

it.each(["BW-030", "BW-034"])("checks availability and starts checkout for %s when measurement is declined", async (productId) => {
  const fetchMock = jest.fn().mockResolvedValueOnce(reply(true, { ok: true, mode: "test", productId }))
    .mockResolvedValueOnce(reply(false, { message: "Please try checkout again." }));
  global.fetch = fetchMock;
  render(<CheckoutButton productId={productId} />);
  const button = await screen.findByRole("button", { name: "Try test checkout →" });
  expect(fetchMock.mock.calls[0][0]).toBe(`/api/shop/availability?productId=${productId}`);
  expect(screen.queryByRole("checkbox")).toBeNull();
  fireEvent.click(button);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Please try checkout again."));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ productId, measurementVersion: "shop-cookies-v3", attribution: {} });
  expect(button).toBeEnabled();
});

it("includes landing-page attribution only after an explicit opt-in", async () => {
  window.history.replaceState(null, "", "/shop/dopamine-flower-print-set/?utm_source=pinterest&gclid=click123");
  const fetchMock = jest.fn().mockResolvedValueOnce(reply(true, { ok: true, mode: "test", productId: "BW-030", sampleFiles: true }))
    .mockResolvedValueOnce(reply(false, { message: "Checkout is being prepared." }));
  global.fetch = ((url:string, opts:RequestInit) => url==="/api/shop/pinterest-region"?Promise.resolve(reply(true,{ok:true})):fetchMock(url,opts)) as typeof fetch;
  render(<CheckoutButton productId="BW-030" />);
  await screen.findByRole("button", { name: "Try test checkout →" });
  saveChoices(true,false); fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ measurementVersion: "shop-cookies-v3", attribution: { utm_source: "pinterest", gclid: "click123" } });
  expect(screen.getByText(/sample file/)).toBeInTheDocument();
});

it("provides recovery guidance without requesting an order when no access link is present", async () => {
  global.fetch = jest.fn(); render(<OrderDownloads />);
  expect(await screen.findByRole("status")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Please open the private download link"));
  expect(global.fetch).not.toHaveBeenCalled();
});

it("removes the private token from the address bar and offers no files for a refunded order", async () => {
  window.history.replaceState(null, "", "/shop/order/#access=private-example-token");
  const fetchMock = jest.fn().mockResolvedValue(reply(true, { ok: true, orderId: "order123", status: "refunded", files: [] }));
  global.fetch = fetchMock;
  const { container } = render(<OrderDownloads />);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("This order was refunded."));
  expect(window.location.hash).toBe("");
  expect(fetchMock.mock.calls[0][1].headers.authorization).toBe("Bearer private-example-token");
  expect(container.innerHTML).not.toContain("private-example-token");
  expect(screen.queryByRole("link", { name: /Sample delivery/ })).not.toBeInTheDocument();
});

it("lets buyers select a ZIP by frame size and download either PDF guide", async () => {
  window.history.replaceState(null, "", "/shop/order/?order=order123");
  const sizes = [
    ["2x3", "2 × 3 ratio", "4 × 6, 8 × 12, 12 × 18 in"],
    ["3x4", "3 × 4 ratio", "6 × 8, 9 × 12, 12 × 16 in"],
    ["4x5", "4 × 5 ratio", "4 × 5, 8 × 10, 12 × 15 in"],
    ["5x7", "5 × 7 ratio", "5 × 7, 10 × 14 in"],
    ["11x14", "11 × 14 ratio", "11 × 14 in"],
    ["iso", "ISO A series", "A5, A4, A3"],
  ];
  const downloads = sizes.map(([ratio, label, frameSizes]) => ({
    id: `prints-${ratio}`, kind: "prints", label, frameSizes, bytes: 236235484,
    url: `/api/shop/download?order=order123&file=prints-${ratio}`,
  }));
  const guides = ["Size guide", "Printing guide"].map((label, i) => ({
    id: i ? "printing" : "sizes", kind: "guide", label, url: `/guide-${i}`, bytes: 32000,
  }));
  global.fetch = jest.fn().mockResolvedValue(reply(true, {
    ok: true, orderId: "order123", status: "paid", filesVersion: "v2", title: "Dopamine Decor Gallery Wall — Set of 21",
    amount: 1499, currency: "cad", emailSent: true, files: [...downloads, ...guides],
  }));
  render(<OrderDownloads />);
  expect(await screen.findByRole("heading", { level: 1, name: "What size is your frame?" })).toBeInTheDocument();
  const choices = within(screen.getByRole("list", { name: "Download prints by frame size" }));
  for (const file of downloads) {
    const link = choices.getByRole("link", { name: `${file.frameSizes} ${file.label} · ZIP · 236.2 MB` });
    expect(link).toHaveAttribute("href", file.url);
    expect(link).toHaveAttribute("download");
  }
  const guideSection = within(screen.getByRole("region", { name: "Size and printing guides" }));
  for (const file of guides) {
    expect(guideSection.getByRole("link", { name: `${file.label} (PDF)` })).toHaveAttribute("href", file.url);
  }
});

it.each([
  { filesVersion: "v1", label: "21 prints · six print ratios", sampleFiles: false },
  { filesVersion: "sample", label: "Sample delivery file", sampleFiles: true },
])("keeps the original download list for a paid $filesVersion receipt", async ({ filesVersion, label, sampleFiles }) => {
  window.history.replaceState(null, "", "/shop/order/?order=order123");
  global.fetch = jest.fn().mockResolvedValue(reply(true, {
    ok: true, orderId: "order123", status: "paid", filesVersion, sampleFiles, title: "Dopamine Decor Gallery Wall — Set of 21",
    amount: 1499, currency: "cad", emailSent: false, files: [{ id: "original", label, url: "/original-file" }],
  }));
  render(<OrderDownloads />);
  expect(await screen.findByRole("link", { name: label })).toHaveAttribute("href", "/original-file");
  expect(screen.getByRole("button", { name: "Retry download email" })).toBeEnabled();
  expect(screen.queryByRole("heading", { name: "What size is your frame?" })).not.toBeInTheDocument();
});

it("shows only the single-print download links on a Spider Lily receipt", async () => {
  window.history.replaceState(null, "", "/shop/order/?order=order456");
  global.fetch = jest.fn().mockResolvedValue(reply(true, {
    ok: true, orderId: "order456", productId: "BW-034", title: "Spider Lily Landscape Japandi",
    status: "paid", filesVersion: "sample", amount: 549, currency: "cad", emailSent: true, sampleFiles: true,
    files: [{ id: "spider-sample", label: "Spider Lily sample", url: "/sample-spider" }],
  }));
  render(<OrderDownloads />);
  expect(await screen.findByRole("link", { name: /Spider Lily sample/ })).toHaveAttribute("href", "/sample-spider");
  expect(screen.getByText("Spider Lily Landscape Japandi")).toBeInTheDocument();
  expect(screen.getByText(/CAD\s+5\.49/)).toBeInTheDocument();
  expect(screen.queryByText(/all 21 prints|what size is your frame/i)).not.toBeInTheDocument();
});

it("uses the regular list for Spider Lily's full v2 package", async () => {
  window.history.replaceState(null, "", "/shop/order/?order=order456");
  global.fetch = jest.fn().mockResolvedValue(reply(true, {
    ok: true, orderId: "order456", productId: "BW-034", title: "Spider Lily Landscape Japandi",
    status: "paid", filesVersion: "v2", amount: 549, currency: "cad", emailSent: true, sampleFiles: false,
    files: [
      { id: "bw034-part-1", label: "2:3, 4:5 and ISO A-series (ZIP)", url: "/first" },
      { id: "bw034-part-2", label: "3:4, 5:7 and 11:14 (ZIP)", url: "/second" },
      { id: "bw034-printing-guide", label: "Printing guide (PDF)", url: "/printing" },
    ],
  }));
  render(<OrderDownloads />);
  expect(await screen.findByRole("link", { name: /Printing guide \(PDF\)/ })).toHaveAttribute("href", "/printing");
  expect(screen.getByRole("link", { name: /ISO A-series/ })).toHaveAttribute("href", "/first");
  expect(screen.getByRole("link", { name: /11:14/ })).toHaveAttribute("href", "/second");
  expect(screen.queryByText(/all 21 prints|what size is your frame/i)).not.toBeInTheDocument();
});

it("shows private review prices and exports only the selected public products", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "false";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  process.env.BLOOM_SHOP_LISTING_REVIEW = "true";
  const { unmount } = render(<ShopPage />);
  const cards = within(screen.getByRole("list", { name: "Botanical prints and paper goods" })).getAllByRole("link");
  const images = cards.filter(link => link.hasAttribute("data-image-link"));
  const captions = cards.filter(link => link.hasAttribute("data-product"));
  expect(images).toHaveLength(30);
  expect(captions).toHaveLength(30);
  images.forEach((image, i) => {
    expect(image.getAttribute("href")?.replace(/\/$/, "")).toBe(`/shop/${captions[i].dataset.product}`);
    expect(image).toHaveAttribute("href", captions[i].getAttribute("href"));
    const control = within(image.closest("li")!).getByRole("button");
    expect(image.contains(control)).toBe(false);
    expect(control).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-pressed", "true");
    expect(image.querySelector('[data-view="second"]')).toHaveAttribute("aria-hidden", "false");
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-pressed", "false");
    expect(image.querySelector('[data-view="second"]')).toHaveAttribute("aria-hidden", "true");
  });
  const kit = captions.find(card => card.textContent?.includes("Vintage Botanical Fussy Cuts Kit"));
  expect(kit).toHaveTextContent("10 printable cutout sheets");
  expect(kit).toHaveTextContent("USD 5.69");
  ["USD 14.99", "USD 4.49", "USD 4.49", "USD 4.89", "USD 4.89", "USD 4.89", "USD 4.89"].forEach((amount, i) => expect(captions[i]).toHaveTextContent(amount));
  unmount();
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "true";
  process.env.BLOOM_SHOP_PUBLISHED_PRODUCTS = "BW-034,BW-036";
  expect(generateStaticParams().map(item => item.slug)).toEqual([
    "dopamine-flower-print-set", "spider-lily-landscape-japandi", "monarch-butterfly-on-flower",
  ]);
});

it("preserves campaign and click identifiers on shop links after filtering without forwarding private parameters", () => {
  process.env.BLOOM_SHOP_LISTING_REVIEW = "true";
  window.history.replaceState(null, "", "/shop/?utm_source=pinterest&utm_campaign=spring%20flowers&epik=pin-click&gclid=google-click&access=private#color");
  render(<ShopPage />);
  const cards = within(screen.getByRole("list", { name: "Botanical prints and paper goods" })).getAllByRole("link");
  expect(cards.filter(link => link.hasAttribute("data-image-link"))).toHaveLength(10);
  expect(cards.filter(link => link.hasAttribute("data-product"))).toHaveLength(10);
  for (const card of cards) {
    const u = new URL(card.getAttribute("href")!, window.location.origin);
    expect(Object.fromEntries(u.searchParams)).toEqual({ utm_source: "pinterest", utm_campaign: "spring flowers", epik: "pin-click", gclid: "google-click" });
  }
});

it("sends one Pinterest product view on explicit opt-in and never a browser checkout", async () => {
  const { optedInShopVisit } = await import("@/lib/shop/pinterest");
  const w = window as Window & { pintrk?: jest.Mock };
  w.pintrk = jest.fn();
  window.history.replaceState(null, "", "/shop/order/#access=private");
  optedInShopVisit("BW-030","1234"); expect(w.pintrk).not.toHaveBeenCalled();
  window.history.replaceState(null, "", "/shop/dopamine-flower-print-set/");
  optedInShopVisit("BW-030","1234"); optedInShopVisit("BW-030","1234");
  expect(w.pintrk.mock.calls.map(c=>c.slice(0,2))).toEqual([["page"],["track","pagevisit"]]);
  delete w.pintrk;
});

it("keeps single-item checkout available on a live cart listing", async () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_CART = "true";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "true";
  delete process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT;
  global.fetch = jest.fn().mockResolvedValue(reply(true, {ok:true,mode:"live",productId:"BW-030",sampleFiles:false}));
  const set = storefrontProducts().find(p => p.id === "BW-030")!;
  render(<>
    <ShopCart catalog={[{ id: set.id, name: set.cardName, slug: set.slug, amount: set.amount }]} mode="live" />
    <ProductPage product={set} />
  </>);
  expect(screen.getByText("USD 14.99")).toBeInTheDocument();
  const add = screen.getByRole("button", { name: /^Add to cart/ });
  expect(add).toBeEnabled();
  expect(add).toHaveTextContent("$14.99");
  const buyNow = screen.getByRole("button", { name: "Buy this set now" });
  await waitFor(() => expect(buyNow).toBeEnabled());
  expect(screen.queryByText("Buy this item separately")).not.toBeInTheDocument();
  const panel = screen.getByText("Your cart").closest("dialog")!;
  panel.showModal = () => { panel.open = true; };
  fireEvent.click(add);
  const cart = within(screen.getByRole("dialog", { name: "Your cart" }));
  expect(cart.getByRole("heading", {name:"Dopamine Decor Gallery Wall"})).toBeInTheDocument();
  expect(cart.getAllByText("USD 14.99")).toHaveLength(2);
  fireEvent.click(cart.getByRole("button", { name: /Remove Dopamine Decor/ }));
  expect(cart.getByText("Your cart is empty")).toBeInTheDocument();
  localStorage.setItem("bw-shop-cart-v1", JSON.stringify(["BW-034"]));
  fireEvent(window, new StorageEvent("storage", { key: "bw-shop-cart-v1" }));
  expect(screen.getByText("Buy this set separately")).toBeInTheDocument();
  localStorage.removeItem("bw-shop-cart-v1");
  fireEvent(window, new StorageEvent("storage", { key: "bw-shop-cart-v1" }));
  expect(screen.getByText("Buy this set now")).toBeInTheDocument();
});

it("keeps other items in the cart when the set is purchased separately", async () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_CART = "true";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "true";
  delete process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT;
  const mock = jest.fn()
    .mockResolvedValueOnce(reply(true, {ok:true,mode:"live",productId:"BW-030",sampleFiles:false}))
    .mockResolvedValueOnce(reply(false, {message:"Test stopped before Stripe"}));
  global.fetch = mock;
  localStorage.setItem("bw-shop-cart-v1", JSON.stringify(["BW-034"]));
  try {
    const set = storefrontProducts().find(p => p.id === "BW-030")!;
    render(<ProductPage product={set} />);
    const direct = await screen.findByRole("button", {name:"Buy this set separately"});
    await waitFor(() => expect(direct).toBeEnabled());
    expect(screen.getByText(/Your cart stays saved/)).toBeInTheDocument();
    fireEvent.click(direct);
    await screen.findByText("Test stopped before Stripe");
    expect(mock.mock.calls[1][0]).toBe("/api/shop/checkout");
    const params = JSON.parse(mock.mock.calls[1][1].body);
    expect(params.productId).toBe("BW-030");
    expect(params.productIds).toBeUndefined();
    expect(JSON.parse(localStorage.getItem("bw-shop-cart-v1")!)).toEqual(["BW-034"]);
  } finally { localStorage.removeItem("bw-shop-cart-v1"); }
});

it("keeps the existing single-item disclosure on other live listings", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_CART = "true";
  process.env.NEXT_PUBLIC_BLOOM_SHOP_LIVE = "true";
  process.env.BLOOM_SHOP_PUBLISHED_PRODUCTS = "BW-034";
  delete process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT;
  const lily = storefrontProducts().find(p => p.id === "BW-034")!;
  global.fetch = jest.fn();
  render(<ProductPage product={lily} />);
  expect(screen.getByText("Buy this item separately").closest("details")!.open).toBe(false);
  expect(global.fetch).not.toHaveBeenCalled();
  expect(screen.queryByText("Buy this set now")).toBeNull();
});
