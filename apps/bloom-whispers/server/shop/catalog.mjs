import { pilotProduct } from "../../lib/shop/catalog.mjs";
import { ShopError } from "./security.mjs";

export { pilotProduct };
export function filesFor(env) {
  if (env.BLOOM_SHOP_SAMPLE_FILES === "true") return [
    { id: "sample", key: "pilot/v1/delivery-test.txt", name: "bloom-whispers-delivery-test.txt", label: "Sample delivery file", contentType: "text/plain; charset=utf-8" },
  ];
  return [
    { id: "prints", key: "BW-030/v1/print-files.zip", name: "bloom-whispers-21-flower-prints.zip", label: "21 prints · six print ratios", contentType: "application/zip" },
    { id: "sizes", key: "BW-030/v1/size-guide.pdf", name: "bloom-whispers-size-guide.pdf", label: "Size guide", contentType: "application/pdf" },
    { id: "printing", key: "BW-030/v1/printing-guide.pdf", name: "bloom-whispers-printing-guide.pdf", label: "Printing guide", contentType: "application/pdf" },
  ];
}

export async function requireFiles(env) {
  const results = await Promise.all(filesFor(env).map(file => env.BLOOM_SHOP_FILES.head(file.key)));
  if (results.some(file => !file || file.size < 1)) throw new ShopError(503, "This collection is being prepared. Please check back soon.");
}
