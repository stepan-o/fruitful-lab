import { SEED } from "./seed";
import { SOURCE_URL } from "./source";
import { SIGNALS, TIERS, type JobEntry, type ScanManifest } from "./types";

const MAX_BYTES = 2_000_000;
const MAX_ENTRIES = 500;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isHttpsUrl(value: unknown): value is string {
    return typeof value === "string" && /^https:\/\//.test(value);
}

// Strict validation so a bad remote manifest never reaches the page.
export function parseManifest(payload: unknown): ScanManifest {
    if (!payload || typeof payload !== "object") throw new Error("Manifest is not an object.");
    const m = payload as Record<string, unknown>;
    if (typeof m.scanDate !== "string" || !DATE.test(m.scanDate)) throw new Error("Invalid scanDate.");
    if (!Array.isArray(m.entries)) throw new Error("Manifest entries missing.");
    if (m.entries.length === 0 || m.entries.length > MAX_ENTRIES) throw new Error("Entry count out of range.");

    const seen = new Set<string>();
    const entries: JobEntry[] = [];
    for (const row of m.entries) {
        if (!row || typeof row !== "object") throw new Error("Invalid entry.");
        const e = row as Record<string, unknown>;
        if (typeof e.company !== "string" || e.company.length === 0) throw new Error("Entry missing company.");
        const key = e.company.toLowerCase();
        if (seen.has(key)) throw new Error(`Duplicate company: ${e.company}`);
        seen.add(key);
        if (!(TIERS as readonly string[]).includes(e.tier as string)) throw new Error(`Invalid tier for ${e.company}.`);
        if (!(SIGNALS as readonly string[]).includes(e.signal as string)) throw new Error(`Invalid signal for ${e.company}.`);
        if (e.priority !== 1 && e.priority !== 2 && e.priority !== 3) throw new Error(`Invalid priority for ${e.company}.`);
        if (!isHttpsUrl(e.applyUrl) || !isHttpsUrl(e.sourceUrl)) throw new Error(`Non-https URL for ${e.company}.`);
        for (const field of ["segment", "roles", "level", "note"] as const) {
            if (typeof e[field] !== "string") throw new Error(`Missing ${field} for ${e.company}.`);
        }
        entries.push({
            company: e.company,
            tier: e.tier as JobEntry["tier"],
            segment: e.segment as string,
            roles: e.roles as string,
            level: e.level as string,
            signal: e.signal as JobEntry["signal"],
            priority: e.priority as JobEntry["priority"],
            applyUrl: e.applyUrl,
            sourceUrl: e.sourceUrl,
            note: e.note as string,
        });
    }
    return { scanDate: m.scanDate, entries };
}

export async function getJobScan(): Promise<ScanManifest> {
    try {
        const response = await fetch(SOURCE_URL, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000) });
        if (!response.ok) return SEED;
        const body = await response.text();
        if (body.length > MAX_BYTES) return SEED;
        return parseManifest(JSON.parse(body));
    } catch {
        // Network failure, invalid JSON or failed validation: keep the page working.
        return SEED;
    }
}