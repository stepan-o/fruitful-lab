import { approvedBatchFiles } from "./approved-batch-files.mjs";
import { unlistedProducts } from "./unlisted-products.mjs";
import { botanicalFiles } from "./botanical-files.mjs";
import { getProductById, liveProduct, offeredLive, saleCandidates } from "../../lib/shop/catalog.mjs";
import { ShopError } from "./security.mjs";

export function requireProduct(id, mode, releaseIds) {
  const unlisted = unlistedProducts.get(id);
  if (unlisted && mode !== "test") {
    // Keep existing receipts readable even if checkout for an item is later closed.
    if (mode === "live" && !(releaseIds ?? "").split(",").some(value => value.trim() === id)) {
      throw new ShopError(400, "Please choose an available product.");
    }
    return { ...unlisted, checkoutOnly: true };
  }
  const product = mode === "test" ? getProductById(id) : saleCandidates.find(item => item.id === id);
  if (!product || (mode === "live" && !offeredLive(product, releaseIds))) throw new ShopError(400, "Please choose an available product.");
  return mode === "live" ? liveProduct(product) : product;
}

function printArchive(ratio, label, frameSizes, bytes) {
  const id = "prints-" + ratio.toLowerCase();
  return { id, key: "BW-030/v2/" + id + ".zip", name: "bloom-whispers-" + id + ".zip",
    label, kind: "prints", ratio, frameSizes, bytes, contentType: "application/zip" };
}

const guides = [
  { id: "sizes", filename: "size-guide.pdf", label: "Size guide", bytes: 33911 },
  { id: "printing", filename: "printing-guide.pdf", label: "Printing guide", bytes: 25351 },
];

function guidesFor(version) {
  return guides.map(({ id, filename, label, bytes }) => ({
    id, key: "BW-030/" + version + "/" + filename, name: "bloom-whispers-" + filename,
    label, contentType: "application/pdf", ...(version === "v2" ? { kind: "guide", bytes } : {}),
  }));
}

const dopamineFiles = new Map([
  ["sample", [
    { id: "sample", key: "pilot/v1/delivery-test.txt", name: "bloom-whispers-delivery-test.txt", label: "Sample delivery file", contentType: "text/plain; charset=utf-8" },
  ]],
  ["v1", [
    { id: "prints", key: "BW-030/v1/print-files.zip", name: "bloom-whispers-21-flower-prints.zip", label: "21 prints · six print ratios", contentType: "application/zip" },
    ...guidesFor("v1"),
  ]],
  ["v2", [
    printArchive("2x3", "2 × 3 ratio", "4 × 6, 8 × 12, 12 × 18 in", 236235484),
    printArchive("3x4", "3 × 4 ratio", "6 × 8, 9 × 12, 12 × 16 in", 191131504),
    printArchive("4x5", "4 × 5 ratio", "4 × 5, 8 × 10, 12 × 15 in", 184168953),
    printArchive("5x7", "5 × 7 ratio", "5 × 7, 10 × 14 in", 204343883),
    printArchive("11x14", "11 × 14 ratio", "11 × 14 in", 168476752),
    printArchive("ISO", "ISO A series", "A5, A4, A3", 206773387),
    ...guidesFor("v2"),
  ]],
]);

const spiderLilyPrints = [
  { id: "bw034-part-1", key: "BW-034/v1/BW-WHITESPIDERLILYJPG1.zip", name: "spider-lily-2x3-4x5-iso.zip",
    label: "2:3, 4:5 and ISO A-series (ZIP)", bytes: 17453160, md5: "9db469831e8c3ded8b1a618892d0c072", contentType: "application/zip" },
  { id: "bw034-part-2", key: "BW-034/v1/BW-WHITESPIDERLILYJPG2.zip", name: "spider-lily-3x4-5x7-11x14.zip",
    label: "3:4, 5:7 and 11:14 (ZIP)", bytes: 17226959, md5: "922dec461324ed1b0762f647f4407f8f", contentType: "application/zip" },
];

// Each receipt resolves only its product's files and the version assigned to the order.
const spiderLilyFiles = new Map([
  ["sample", [{
    id: "spider-lily-sample", key: "BW-034/sample/spider-lily-test.txt", name: "spider-lily-delivery-test.txt",
    label: "Spider Lily sample delivery file", bytes: 128, contentType: "text/plain; charset=utf-8",
  }]],
  ["v1", [
    ...spiderLilyPrints,
    { id: "bw034-thank-you", key: "BW-034/v1/BW-WHITESPIDERLILY_THANKYOU.jpg", name: "spider-lily-printing-guide.jpg",
      label: "Thank-you and printing guide (JPG)", bytes: 2672023, md5: "799c8e25dbfa1a8570e30d0d0efef0bf", contentType: "image/jpeg" },
  ]],
  ["v2", [
    ...spiderLilyPrints,
    { id: "bw034-printing-guide", key: "BW-034/v2/white-spider-lily-printing-guide.pdf", name: "white-spider-lily-printing-guide.pdf",
      label: "Printing guide (PDF)", bytes: 51292, md5: "90f2967bbbb9017354214972884656b5", contentType: "application/pdf" },
  ]],
]);

const monarchFiles = new Map([["v1", [
  { id: "bw036-part-1", key: "BW-036/v1/BW-MONARCHONFLOWER.zip", name: "BW-MONARCHONFLOWER.zip",
    label: "ISO A-series, 5:7 and 11:14 (ZIP)", bytes: 10587421,
    md5: "8954c25b48ca03cedd118c168578eb13", contentType: "application/zip" },
  { id: "bw036-part-2", key: "BW-036/v1/BW-MONARCHONFLOWER1.zip", name: "BW-MONARCHONFLOWER1.zip",
    label: "2:3, 3:4 and 4:5 (ZIP) · For 8 × 10, print JPG 6 (4000 × 5000)", bytes: 10583896,
    md5: "8978eec5df7bd9171ddddbfca4fe2fa7", contentType: "application/zip" },
]]]);

const delivery = new Map([
  ...Object.entries({ ...botanicalFiles, ...approvedBatchFiles }).map(([id, files]) => [id, { versions: new Map([["v1", files]]), fullVersion: "v1" }]),
  ["BW-036", { versions: monarchFiles, fullVersion: "v1" }],
  ["BW-030", { versions: dopamineFiles, fullVersion: "v2" }],
  ["BW-034", { versions: spiderLilyFiles, fullVersion: "v2" }],
]);

export function checkoutFilesVersion(env, productId, mode) {
  if (mode !== "live" && env.BLOOM_SHOP_SAMPLE_FILES !== "false") return "sample";
  const version = delivery.get(productId)?.fullVersion;
  if (!version) throw new ShopError(503, "This artwork is being prepared. Please check back soon.");
  return version;
}

export function orderFilesVersion(order) {
  // During rollout an older writer can still insert a row with no version.
  return order.files_version ?? (order.sample_files === 0 ? "v1" : "sample");
}

export function filesFor(productId, version) {
  const files = delivery.get(productId)?.versions.get(version);
  if (!files) throw new ShopError(503, "Your files are temporarily unavailable. Please contact us for help.");
  return files;
}

export function matchesFile(object, file) {
  if (!object || object.size <= 0 || (file.bytes !== undefined && object.size !== file.bytes)) return false;
  if (!file.md5) return true;
  // R2 supplies full-object MD5 for single-part uploads. Multipart ETags are a
  // different digest; their SHA-256 is verified over the entire staged download.
  const checksum = object.checksums?.md5;
  if (checksum) return Array.from(new Uint8Array(checksum), byte => byte.toString(16).padStart(2, "0")).join("") === file.md5;
  if (/^[a-f0-9]{32}$/i.test(object.etag ?? "")) return object.etag.toLowerCase() === file.md5;
  return true;
}

export async function requireFiles(env, productId, version) {
  const files = filesFor(productId, version);
  const results = await Promise.all(files.map(file => env.BLOOM_SHOP_FILES.head(file.key)));
  if (results.some((object, i) => !matchesFile(object, files[i])))
    throw new ShopError(503, "This collection is being prepared. Please check back soon.");
}
