import { pilotProduct } from "../../lib/shop/catalog.mjs";
import { ShopError } from "./security.mjs";

export { pilotProduct };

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

const manifests = new Map([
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

export function checkoutFilesVersion(env) {
  return env.BLOOM_SHOP_SAMPLE_FILES === "false" ? "v2" : "sample";
}

export function orderFilesVersion(order) {
  // During rollout an older writer can still insert a row with no version.
  return order.files_version ?? (order.sample_files === 0 ? "v1" : "sample");
}

export function filesFor(version) {
  const files = manifests.get(version);
  if (!files) throw new ShopError(503, "Your files are temporarily unavailable. Please contact us for help.");
  return files;
}

export function matchesFile(object, file) {
  return Boolean(object && object.size > 0 && (file.bytes === undefined || object.size === file.bytes));
}

export async function requireFiles(env, version) {
  const files = filesFor(version);
  const results = await Promise.all(files.map(file => env.BLOOM_SHOP_FILES.head(file.key)));
  if (results.some((object, i) => !matchesFile(object, files[i])))
    throw new ShopError(503, "This collection is being prepared. Please check back soon.");
}
