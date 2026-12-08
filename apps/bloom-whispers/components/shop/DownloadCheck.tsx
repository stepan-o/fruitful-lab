"use client";

import { useEffect, useState } from "react";

type ReceiptFile = { id: string; kind: "prints" | "guide"; url: string; bytes: number };
type Result = { id: string; bytes: number; etag?: string; startSha?: string; tailSha?: string; guideSha?: string; error?: string };
const prefixBytes = 4096;
const suffixBytes = 32768;
const maxGuideBytes = 65536;
class CheckFailure extends Error {}

function requireCheck(condition: unknown, message: string): asserts condition {
  if (!condition) throw new CheckFailure(message);
}

async function boundedDigest(response: Response, bytes: number) {
  const reader = response.body?.getReader();
  requireCheck(reader, "File body was empty.");
  const data = new Uint8Array(bytes);
  let received = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      requireCheck(value.length <= bytes - received, "File body exceeded the requested byte count.");
      data.set(value, received);
      received += value.length;
    }
    requireCheck(received === bytes, "Transfer ended before the expected byte count.");
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally { reader.releaseLock(); }
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
}

async function checkFile(file: ReceiptFile, orderId: string, signal: AbortSignal): Promise<Result> {
  const url = new URL(file.url, window.location.origin);
  requireCheck(url.origin === window.location.origin && url.pathname === "/api/shop/download"
    && !url.username && !url.password && !url.hash && url.searchParams.size === 2
    && url.searchParams.get("order") === orderId && url.searchParams.get("file") === file.id, "Unexpected receipt link.");
  requireCheck(Number.isSafeInteger(file.bytes) && (file.kind === "prints"
    ? file.bytes >= suffixBytes : file.bytes > 0 && file.bytes <= maxGuideBytes), "Unexpected file size.");
  const options: RequestInit = { signal, redirect: "error", mode: "same-origin", credentials: "same-origin", cache: "no-store", referrerPolicy: "no-referrer" };
  const head = await fetch(url.href, { ...options, method: "HEAD" });
  requireCheck(head.status === 200, `Metadata request returned ${head.status}.`);
  const etag = head.headers.get("etag");
  requireCheck(etag && /^"[A-Za-z0-9_-]{1,128}"$/.test(etag), "Missing a strong file version.");
  requireCheck(head.headers.get("accept-ranges") === "bytes", "Byte-range support was missing.");
  const type = file.kind === "prints" ? "application/zip" : "application/pdf";

  function checkHeaders(response: Response, length: number) {
    const headers = response.headers;
    requireCheck(headers.get("etag") === etag, "The file version changed during the check.");
    requireCheck(headers.get("content-length") === String(length), "File length did not match.");
    requireCheck(headers.get("content-type")?.split(";")[0] === type, "Unexpected file type.");
    const cache = headers.get("cache-control")?.toLowerCase().split(",").map(part => part.trim());
    requireCheck(cache?.includes("private") && cache.includes("no-store"), "Private cache settings were missing.");
  }
  checkHeaders(head, file.bytes);

  async function read(start?: number, end?: number) {
    const isRange = start !== undefined && end !== undefined;
    const length = isRange ? end - start + 1 : file.bytes;
    const headers: HeadersInit = isRange ? { Range: `bytes=${start}-${end}`, "If-Range": etag! } : {};
    const response = await fetch(url.href, { ...options, headers });
    try {
      requireCheck(response.status === (isRange ? 206 : 200), `File request returned ${response.status}.`);
      checkHeaders(response, length);
      requireCheck(response.headers.get("content-range") === (isRange ? `bytes ${start}-${end}/${file.bytes}` : null),
        "The returned byte range did not match.");
    } catch (error) {
      // A server that ignores Range could send an entire ZIP. Stop at the headers.
      await response.body?.cancel().catch(() => {});
      throw error;
    }
    return boundedDigest(response, length);
  }

  const result: Result = { id: file.id, bytes: file.bytes, etag };
  if (file.kind === "guide") result.guideSha = await read();
  else {
    result.startSha = await read(0, prefixBytes - 1);
    result.tailSha = await read(file.bytes - suffixBytes, file.bytes - 1);
  }
  return result;
}

export function DownloadCheck({ files, orderId }: { files: ReceiptFile[]; orderId: string }) {
  const [rows, setRows] = useState<Result[]>([]);
  const valid = files.length === 8 && new Set(files.map(file => file.id)).size === 8
    && files.filter(file => file.kind === "prints" && /^prints-(2x3|3x4|4x5|5x7|11x14|iso)$/.test(file.id)).length === 6
    && files.filter(file => file.kind === "guide" && ["sizes", "printing"].includes(file.id)).length === 2;
  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    async function run() {
      const checked: Result[] = [];
      for (const file of files) {
        if (controller.signal.aborted) return;
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]);
        try { checked.push(await checkFile(file, orderId, signal)); }
        catch (error) {
          if (controller.signal.aborted) return;
          const message = error instanceof CheckFailure ? error.message : signal.aborted ? "Request timed out." : "Request could not be completed.";
          checked.push({ id: file.id, bytes: file.bytes, error: message });
        }
        if (!controller.signal.aborted) setRows([...checked]);
      }
    }
    const timer = setTimeout(run, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [files, orderId, valid]);

  return <section aria-labelledby="pilot-download-check">
    <h2 id="pilot-download-check">Pilot download check</h2>
    <p role="status">{valid ? `${rows.filter(row => !row.error).length} of 8 files checked${rows.length === 8 ? " · complete" : " · checking…"}` : "Unexpected file list."}</p>
    <ul style={{ overflowWrap: "anywhere" }}>{rows.map(row => <li key={row.id}>
      <strong>{row.id}</strong> · {row.bytes} bytes
      {row.error ? <div>{row.error}</div> : <>
        <div>ETag <code>{row.etag}</code></div>
        {row.startSha && <div>First 4 KiB SHA-256 <code>{row.startSha}</code></div>}
        {row.tailSha && <div>Last 32 KiB SHA-256 <code>{row.tailSha}</code></div>}
        {row.guideSha && <div>Full PDF SHA-256 <code>{row.guideSha}</code></div>}
      </>}
    </li>)}</ul>
  </section>;
}
