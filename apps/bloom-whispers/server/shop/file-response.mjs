import { matchesFile } from "./catalog.mjs";
import { ShopError } from "./security.mjs";

// Unsupported units, multipart requests and malformed ranges may use a normal 200.
function singleByteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Number(match[2]) : size - 1;
  if (start >= size || start > end) return { unsatisfiable: true };
  return { offset: start, length: Math.min(end, size - 1) - start + 1 };
}

function fileHeaders(file, object) {
  const headers = new Headers({
    "content-type": file.contentType,
    "content-length": String(object.size),
    "content-disposition": `attachment; filename="${file.name}"`,
    "cache-control": "private, no-store",
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
    "cross-origin-resource-policy": "same-origin",
    "accept-ranges": "bytes",
  });
  if (object.httpEtag) headers.set("etag", object.httpEtag);
  return headers;
}

async function checkObject(object, file) {
  if (matchesFile(object, file)) return;
  await object?.body?.cancel?.();
  throw new ShopError(503, "Your file is temporarily unavailable. Please contact us for help.");
}

export async function fileResponse(request, bucket, file) {
  const rangeHeader = request.headers.get("range");
  if (request.method === "HEAD" || rangeHeader) {
    const metadata = await bucket.head(file.key);
    await checkObject(metadata, file);
    const headers = fileHeaders(file, metadata);
    if (request.method === "HEAD") return new Response(null, { headers });

    // An older or weak If-Range validator requires a complete new representation.
    const validator = request.headers.get("if-range");
    if (metadata.etag && (validator === null || validator === metadata.httpEtag)) {
      const range = singleByteRange(rangeHeader, metadata.size);
      if (range?.unsatisfiable) {
        headers.set("content-range", `bytes */${metadata.size}`);
        headers.set("content-length", "0");
        return new Response(null, { status: 416, headers });
      }
      if (range) {
        // Pin the read to the object whose size and validator we just checked.
        const object = await bucket.get(file.key, { range, onlyIf: { etagMatches: metadata.etag } });
        if (object?.body != null && object.etag === metadata.etag && object.size === metadata.size
            && object.range?.offset === range.offset && object.range?.length === range.length) {
          headers.set("content-range", `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);
          headers.set("content-length", String(range.length));
          return new Response(object.body, { status: 206, headers });
        }
        await object?.body?.cancel?.();
        // Changed or deleted between head and get. Re-read as a full response.
      }
    }
  }
  const object = await bucket.get(file.key);
  await checkObject(object, file);
  return new Response(object.body, { headers: fileHeaders(file, object) });
}
