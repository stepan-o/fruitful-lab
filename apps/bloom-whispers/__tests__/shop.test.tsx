import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CheckoutButton } from "@/components/shop/CheckoutButton";
import { OrderDownloads } from "@/components/shop/OrderDownloads";

function reply(ok: boolean, data: object) { return { ok, json: async () => data } as Response; }
const originalFetch = global.fetch;
beforeEach(() => { window.history.replaceState(null, "", "/shop/dopamine-flower-print-set/"); });
afterEach(() => { global.fetch = originalFetch; jest.restoreAllMocks(); });

it("keeps checkout disabled when required setup is unavailable", async () => {
  global.fetch = jest.fn().mockResolvedValue(reply(false, { message: "Checkout is being prepared." }));
  render(<CheckoutButton />);
  expect(await screen.findByRole("button", { name: "Coming soon" })).toBeDisabled();
  expect(screen.getByRole("status")).toHaveTextContent("Checkout is being prepared.");
});

it("allows checkout with measurement declined and surfaces a recoverable payment error", async () => {
  const fetchMock = jest.fn().mockResolvedValueOnce(reply(true, { ok: true, mode: "test" }))
    .mockResolvedValueOnce(reply(false, { message: "Please try checkout again." }));
  global.fetch = fetchMock;
  render(<CheckoutButton />);
  const button = await screen.findByRole("button", { name: "Try test checkout →" });
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  fireEvent.click(button);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Please try checkout again."));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ productId: "BW-030", measurementConsent: false, attribution: {} });
  expect(button).toBeEnabled();
});

it("includes landing-page attribution only after an explicit opt-in", async () => {
  window.history.replaceState(null, "", "/shop/dopamine-flower-print-set/?utm_source=pinterest&gclid=click123");
  const fetchMock = jest.fn().mockResolvedValueOnce(reply(true, { ok: true, mode: "test", sampleFiles: true }))
    .mockResolvedValueOnce(reply(false, { message: "Checkout is being prepared." }));
  global.fetch = fetchMock;
  render(<CheckoutButton />);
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
