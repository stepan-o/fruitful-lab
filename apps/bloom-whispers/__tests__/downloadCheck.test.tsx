/** @jest-environment-options {"url":"https://bloom-whispers-shop-pilot.pages.dev/"} */
import { createHash } from "node:crypto";
import { StrictMode } from "react";
import { ReadableStream } from "node:stream/web";
import { render, screen, waitFor } from "@testing-library/react";
import { DownloadCheck } from "@/components/shop/DownloadCheck";
import { OrderDownloads } from "@/components/shop/OrderDownloads";

const orderId = "00000000-0000-4000-8000-000000000001";
const ids = ["prints-2x3", "prints-3x4", "prints-4x5", "prints-5x7", "prints-11x14", "prints-iso", "sizes", "printing"];
const files = ids.map((id, i) => ({
  id,
  url: `/api/shop/download?order=${orderId}&file=${id}`,
  kind: i < 6 ? "prints" as const : "guide" as const,
  bytes: i < 6 ? 190_000_000 + i : 1_000 + i,
  frameSizes: "4 × 6 in",
  label: id,
}));
const originalFetch = global.fetch;
const originalSubtle = Object.getOwnPropertyDescriptor(crypto, "subtle");

function bytesAt(fileIndex: number, start: number, length: number) {
  return Uint8Array.from({ length }, (_, i) => (fileIndex * 3 + start + i) % 251);
}

function sha(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

beforeEach(() => {
  Object.defineProperty(crypto, "subtle", { configurable: true, value: {
    digest: async (algorithm: string, bytes: ArrayBuffer | Uint8Array) => {
      if (algorithm !== "SHA-256") throw new Error("Unexpected digest");
      return Uint8Array.from(createHash("sha256").update(new Uint8Array(bytes)).digest()).buffer;
    },
  } });
});
afterEach(() => {
  global.fetch = originalFetch;
  if (originalSubtle) Object.defineProperty(crypto, "subtle", originalSubtle);
  else Reflect.deleteProperty(crypto, "subtle");
});

function headerValue(headers: HeadersInit | undefined, wanted: string) {
  if (!headers) return null;
  if ("get" in headers && typeof headers.get === "function") return headers.get(wanted);
  const entries = Array.isArray(headers) ? headers : Object.entries(headers);
  return entries.find(([name]) => name.toLowerCase() === wanted.toLowerCase())?.[1] || null;
}

function mockDownloads(interruptFirst = false) {
  const ignoredRange = { cancel: jest.fn().mockResolvedValue(undefined), getReader: jest.fn(), arrayBuffer: jest.fn() };
  const ranges: (string | null)[][] = files.map(() => []);
  let servedBytes = 0;
  const fetchMock = jest.fn(async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(input, window.location.origin);
    expect(url.origin).toBe(window.location.origin);
    expect(url.pathname).toBe("/api/shop/download");
    expect(url.searchParams.get("order")).toBe(orderId);
    const index = ids.indexOf(url.searchParams.get("file") || "");
    if (index < 0) throw new Error("Unexpected file");
    const file = files[index];
    const etag = `"fixture-${index}"`;
    const range = headerValue(init.headers, "range");
    const method = init.method || "GET";
    const headers: Record<string, string> = {
      etag, "accept-ranges": "bytes", "content-length": String(file.bytes),
      "content-type": file.kind === "prints" ? "application/zip" : "application/pdf",
      "cache-control": "private, no-store",
    };
    const fields = { headers: { get: (key: string) => headers[key.toLowerCase()] || null }, ok: true, redirected: false };
    if (method === "HEAD") return { ...fields, status: 200, body: null };
    ranges[index].push(range);
    if (interruptFirst && index === 0 && range) {
      return { ...fields, status: 200, body: ignoredRange, arrayBuffer: ignoredRange.arrayBuffer };
    }
    let start = 0, end = file.bytes - 1;
    if (file.kind === "prints") {
      expect(headerValue(init.headers, "if-range")).toBe(etag);
      const match = /^bytes=(\d+)-(\d+)$/.exec(range || "");
      if (!match) throw new Error("ZIP request must specify bounded bytes");
      start = Number(match[1]); end = Number(match[2]);
      if (end - start + 1 > 32_768) throw new Error("Too many bytes requested");
      headers["content-range"] = `bytes ${start}-${end}/${file.bytes}`;
      headers["content-length"] = String(end - start + 1);
    }
    const bytes = bytesAt(index, start, end - start + 1);
    servedBytes += bytes.length;
    return { ...fields, status: range ? 206 : 200, body: new ReadableStream<Uint8Array>({
      start(controller) { controller.enqueue(bytes); controller.close(); },
    }), arrayBuffer: async () => bytes.buffer };
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return { ignoredRange, ranges, fetchMock, servedBytes: () => servedBytes };
}

it("checks both ends of all six ZIPs and the complete contents of both guides", async () => {
  const fixture = mockDownloads();
  const { container } = render(<DownloadCheck orderId={orderId} files={files} />);
  await waitFor(() => expect(container).toHaveTextContent(/8 of 8 files checked/i));
  for (const [index, file] of files.entries()) {
    if (file.kind === "prints") {
      expect(fixture.ranges[index]).toEqual(["bytes=0-4095", `bytes=${file.bytes - 32768}-${file.bytes - 1}`]);
      expect(container).toHaveTextContent(sha(bytesAt(index, 0, 4096)));
      expect(container).toHaveTextContent(sha(bytesAt(index, file.bytes - 32768, 32768)));
    } else {
      expect(fixture.ranges[index]).toEqual([null]);
      expect(container).toHaveTextContent(sha(bytesAt(index, 0, file.bytes)));
    }
  }
  expect(fixture.fetchMock).toHaveBeenCalledTimes(22);
  expect(fixture.servedBytes()).toBe(6 * (4096 + 32768) + files[6].bytes + files[7].bytes);
});

it("cancels an unexpected full ZIP and continues checking the other files", async () => {
  const fixture = mockDownloads(true);
  const { container } = render(<DownloadCheck orderId={orderId} files={files} />);
  await waitFor(() => expect(container).toHaveTextContent(/7 of 8 files checked/i));
  expect(fixture.ignoredRange.cancel).toHaveBeenCalled();
  expect(fixture.ignoredRange.getReader).not.toHaveBeenCalled();
  expect(fixture.ignoredRange.arrayBuffer).not.toHaveBeenCalled();
  expect(container).toHaveTextContent(sha(bytesAt(7, 0, files[7].bytes)));
});

it("opens an ordinary paid pilot receipt without running download checks", async () => {
  window.history.replaceState(null, "", `/shop/order/?order=${orderId}`);
  const fetchMock = jest.fn().mockResolvedValue({
    ok: true, json: async () => ({ ok: true, orderId, status: "paid", filesVersion: "v2", sampleFiles: false,
      title: "Flower prints", amount: 1499, currency: "cad", files, emailSent: true }),
  });
  global.fetch = fetchMock;
  render(<OrderDownloads />);
  expect(await screen.findByRole("heading", { name: "What size is your frame?" })).toBeInTheDocument();
  expect(fetchMock.mock.calls.map(call => call[0])).toEqual(["/api/shop/order"]);
});


it("never contacts an unexpected origin or exposes a receipt capability", async () => {
  const invalid = files.map((file, i) => i === 0
    ? { ...file, url: "https://unrelated.example" + file.url + "&access=private-example" }
    : file);
  const fixture = mockDownloads();
  const { container } = render(<DownloadCheck orderId={orderId} files={invalid} />);
  await waitFor(() => expect(container).toHaveTextContent(/7 of 8 files checked/i));
  const destinations = fixture.fetchMock.mock.calls.map(([url]) => String(url));
  expect(destinations.every(url => !url.includes("unrelated.example") && !url.includes("private-example"))).toBe(true);
  expect(container.innerHTML).not.toContain("private-example");
});

it("retains the explicit pilot check when StrictMode reopens a private receipt", async () => {
  window.history.replaceState(null, "", "/shop/order/?check=downloads#access=private-example");
  const fixture = mockDownloads();
  const requests: RequestInit[] = [];
  global.fetch = (async (input: string | URL, init: RequestInit = {}) => {
    if (String(input) === "/api/shop/order") {
      requests.push(init);
      return { ok: true, json: async () => ({ ok: true, orderId, status: "paid", filesVersion: "v2", sampleFiles: false,
        title: "Flower prints", amount: 1499, currency: "cad", files, emailSent: true }) };
    }
    return fixture.fetchMock(input, init);
  }) as typeof fetch;
  const { container } = render(<StrictMode><OrderDownloads /></StrictMode>);
  await waitFor(() => expect(container).toHaveTextContent(/8 of 8 files checked/i));
  expect(requests.every(init => headerValue(init.headers, "authorization") === "Bearer private-example")).toBe(true);
  expect(window.location.hash).toBe("");
  expect(window.location.search).toBe(`?order=${orderId}`);
  expect(container.innerHTML).not.toContain("private-example");
  expect(fixture.fetchMock).toHaveBeenCalledTimes(22);
  for (const [, options] of fixture.fetchMock.mock.calls) {
    expect(headerValue(options?.headers, "authorization")).toBeNull();
  }
});
