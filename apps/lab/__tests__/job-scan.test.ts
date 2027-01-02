import { getJobScan, parseManifest } from "@/lib/job-scan/data";
import { SEED } from "@/lib/job-scan/seed";

describe("job-scan parseManifest", () => {
    it("accepts the bundled seed", () => {
        const parsed = parseManifest(SEED);
        expect(parsed.scanDate).toBe(SEED.scanDate);
        expect(parsed.entries.length).toBe(SEED.entries.length);
        expect(parsed.entries.length).toBeGreaterThan(50);
    });

    it("rejects duplicate companies", () => {
        const entry = SEED.entries[0];
        expect(() => parseManifest({ scanDate: "2026-12-31", entries: [entry, entry] })).toThrow(/Duplicate/);
    });

    it("rejects non-https urls", () => {
        const entry = { ...SEED.entries[0], applyUrl: "http://example.com" };
        expect(() => parseManifest({ scanDate: "2026-12-31", entries: [entry] })).toThrow(/https/);
    });

    it("rejects invalid tier, signal and priority", () => {
        expect(() => parseManifest({ scanDate: "2026-12-31", entries: [{ ...SEED.entries[0], tier: "nope" }] })).toThrow(/tier/);
        expect(() => parseManifest({ scanDate: "2026-12-31", entries: [{ ...SEED.entries[0], signal: "nope" }] })).toThrow(/signal/);
        expect(() => parseManifest({ scanDate: "2026-12-31", entries: [{ ...SEED.entries[0], priority: 9 }] })).toThrow(/priority/);
    });

    it("rejects a bad scanDate and an empty entry list", () => {
        expect(() => parseManifest({ scanDate: "nope", entries: SEED.entries })).toThrow(/scanDate/);
        expect(() => parseManifest({ scanDate: "2026-12-31", entries: [] })).toThrow(/count/);
    });
});

describe("job-scan getJobScan", () => {
    const originalFetch = globalThis.fetch;
    afterEach(() => {
        globalThis.fetch = originalFetch;
        jest.restoreAllMocks();
    });

    it("returns the parsed remote manifest when valid", async () => {
        const remote = { scanDate: "2027-01-01", entries: [SEED.entries[0]] };
        (globalThis as unknown as { fetch: jest.Mock }).fetch = jest.fn().mockResolvedValue({
            ok: true,
            text: async () => JSON.stringify(remote),
        } as Response);
        const result = await getJobScan();
        expect(result.scanDate).toBe("2027-01-01");
        expect(result.entries.length).toBe(1);
    });

    it("falls back to the seed on network failure", async () => {
        (globalThis as unknown as { fetch: jest.Mock }).fetch = jest.fn().mockRejectedValue(new Error("network"));
        expect(await getJobScan()).toEqual(SEED);
    });

    it("falls back to the seed on invalid remote data", async () => {
        (globalThis as unknown as { fetch: jest.Mock }).fetch = jest.fn().mockResolvedValue({
            ok: true,
            text: async () => JSON.stringify({ scanDate: "bad", entries: [] }),
        } as Response);
        expect(await getJobScan()).toEqual(SEED);
    });

    it("falls back to the seed on a non-ok response", async () => {
        (globalThis as unknown as { fetch: jest.Mock }).fetch = jest.fn().mockResolvedValue({
            ok: false,
            text: async () => "",
        } as Response);
        expect(await getJobScan()).toEqual(SEED);
    });
});