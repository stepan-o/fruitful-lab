import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ShopPage from "@/app/shop/page";
import { generateStaticParams, generateMetadata } from "@/app/shop/[slug]/page";
import { products, getProductById } from "@/lib/shop/catalog.mjs";
import { CheckoutButton } from "@/components/shop/CheckoutButton";
import { OrderDownloads } from "@/components/shop/OrderDownloads";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { ProductPage } from "@/components/shop/ProductPage";

function reply(ok: boolean, data: object) { return { ok, json: async () => data } as Response; }
const originalFetch = global.fetch;
const pilotFlag = process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT;
beforeEach(() => { window.history.replaceState(null, "", "/shop/dopamine-flower-print-set/"); });
afterEach(() => {
  global.fetch = originalFetch;
  if (pilotFlag === undefined) delete process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT;
  else process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = pilotFlag;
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

it("keeps the shop waitlist when the pilot is disabled", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  render(<ShopPage />);
  expect(screen.getByRole("heading", { name: "Something beautiful is growing" })).toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "Printable wall art" })).not.toBeInTheDocument();
  expect(generateStaticParams()).toEqual([{ slug: "dopamine-flower-print-set" }]);
});

it("gives the single print its own gallery, price and description", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  render(<ProductPage product={getProductById("BW-034")!} />);
  expect(screen.getByRole("heading", { name: "Spider Lily Landscape Japandi" })).toBeInTheDocument();
  expect(screen.getByRole("img")).toHaveAttribute("src", "/assets/shop/bw034-gallery-wall.webp");
  expect(screen.getByText("CAD 5.49")).toBeInTheDocument();
  const printing = within(screen.getByRole("region", { name: "Printing and delivery" }));
  const packageDetails = printing.getByText(/Two ZIP files hold six JPG versions/);
  expect(packageDetails).toHaveTextContent("2:3, 3:4, 4:5, 5:7, 11:14, and ISO A-series");
  expect(packageDetails).toHaveTextContent("A separate printing guide is included. Test orders deliver a sample file.");
  expect(screen.queryByText(/all 21/i)).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /test checkout/i })).not.toBeInTheDocument();
});

it("shows the gallery and all 21 designs in the product description before the price", () => {
  process.env.NEXT_PUBLIC_BLOOM_SHOP_PILOT = "false";
  render(<ProductPage product={getProductById("BW-030")!} />);
  const description = within(screen.getByRole("region", { name: "Dopamine Decor Flower Prints · Set of 21" }));
  const gallery = description.getByRole("region", { name: "Product photos" });
  expect(within(gallery).getByRole("img")).toHaveAttribute("src", "/assets/shop/bw030-gallery-wall.webp");
  const thumbnails = within(gallery).getByRole("group", { name: "Choose a photo" });
  const choices = within(thumbnails).getAllByRole("button");
  expect(choices).toHaveLength(13);
  choices.forEach((choice, index) => {
    fireEvent.click(choice);
    expect(within(gallery).getByRole("status")).toHaveTextContent(`Photo ${index + 1} of 13`);
    expect(choice).toHaveAttribute("aria-label", `Photo ${index + 1}: ${within(gallery).getByRole("img").getAttribute("alt")}`);
  });
  const overview = description.getByRole("img", { name: "Collection overview showing the 21 flower print designs together" });
  expect(overview).toHaveAttribute("src", "/assets/shop/bw030-all-21.webp");
  expect(gallery.compareDocumentPosition(overview)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(overview.compareDocumentPosition(description.getByText("Provisional preview price")))
    .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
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
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  fireEvent.click(button);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Please try checkout again."));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ productId, measurementConsent: false, attribution: {} });
  expect(button).toBeEnabled();
});

it("includes landing-page attribution only after an explicit opt-in", async () => {
  window.history.replaceState(null, "", "/shop/dopamine-flower-print-set/?utm_source=pinterest&gclid=click123");
  const fetchMock = jest.fn().mockResolvedValueOnce(reply(true, { ok: true, mode: "test", productId: "BW-030", sampleFiles: true }))
    .mockResolvedValueOnce(reply(false, { message: "Checkout is being prepared." }));
  global.fetch = fetchMock;
  render(<CheckoutButton productId="BW-030" />);
  await screen.findByRole("button", { name: "Try test checkout →" });
  fireEvent.click(screen.getByRole("checkbox")); fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ measurementConsent: true, attribution: { utm_source: "pinterest", gclid: "click123" } });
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
    ok: true, orderId: "order123", status: "paid", filesVersion: "v2", title: "Dopamine Decor Flower Print Set of 21",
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
    ok: true, orderId: "order123", status: "paid", filesVersion, sampleFiles, title: "Dopamine Decor Flower Print Set of 21",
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
