/** KVP-0001 live profile: the kernel↔viewer contract actually served by the Rust kernel.
 * Four canonical-state channels only; overlays, render_spec and manifest metadata stay
 * outside the canonical state and step_hash. Historical TS study schemas live elsewhere. */
export const KVP_VERSION = "0.1";
export const channels = ["WORLD", "AGENTS", "ITEMS", "EVENTS"];
export const subscription = { stream: "LIVE", channels, diff_policy: "DIFF_ONLY", snapshot_policy: "ON_JOIN", compression: "NONE" };
export type Actor = { agent_id: string; x: number; y: number; room: string; facing: string; moving: boolean; walked: number; injured: boolean; action: string };
export type Item = { item_id: string; x: number; y: number; stage: number; holder: string };
export type Utterance = { event_id: string; tick: number; until: number; speaker: string; text: string };
export type Envelope = { kvp_version: string; msg_type: string; msg_id: string; sent_at_ms: number; payload: Record<string, unknown> };
export function envelope(type: string, id: number, payload: object): Envelope {
  return { kvp_version: KVP_VERSION, msg_type: type, msg_id: "00000000-0000-4000-8000-" + id.toString(16).padStart(12, "0"), sent_at_ms: 0, payload: { ...payload } };
}
export function validEnvelope(v: unknown): v is Envelope {
  if (!v || typeof v !== "object") return false;
  const e = v as Envelope;
  return e.kvp_version === KVP_VERSION && typeof e.msg_type === "string" && typeof e.msg_id === "string" && !!e.msg_id && Number.isSafeInteger(e.sent_at_ms) && !!e.payload && typeof e.payload === "object" && !Array.isArray(e.payload);
}
/** Q1E3, round half away from zero, per canonicalization §3. */
export function quantize(x: number) {
  if (!Number.isFinite(x)) throw Error("Non-finite wire number");
  return (Math.sign(x) * Math.round(Math.abs(x) * 1000)) / 1000 || 0;
}
export function canonical(v: unknown): string {
  if (typeof v === "number") return JSON.stringify(quantize(v));
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  if (v && typeof v === "object") {
    const record = v as Record<string, unknown>;
    return "{" + Object.keys(record).sort().map(k => JSON.stringify(k) + ":" + canonical(record[k])).join(",") + "}";
  }
  if (v === null || typeof v === "boolean" || typeof v === "string") return JSON.stringify(v);
  throw Error("Cannot canonicalize this value");
}
export async function digest(state: unknown) {
  const bytes = new TextEncoder().encode(canonical(state));
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), n => n.toString(16).padStart(2, "0")).join("");
}
export const order = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;