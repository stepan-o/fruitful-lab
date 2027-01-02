export const TIERS = ["gaming", "edutainment", "product", "channel"] as const;
export type Tier = (typeof TIERS)[number];

export const SIGNALS = ["mx", "world", "agency", "restricted", "monitor", "board"] as const;
export type Signal = (typeof SIGNALS)[number];

export type JobEntry = {
    company: string;
    tier: Tier;
    segment: string;
    roles: string;
    level: string;
    signal: Signal;
    priority: 1 | 2 | 3;
    applyUrl: string;
    sourceUrl: string;
    note: string;
};

export type ScanManifest = {
    scanDate: string;
    entries: JobEntry[];
};

export const TIER_LABEL: Record<Tier, string> = {
    gaming: "Gaming analytics/DS",
    edutainment: "Edutainment",
    product: "Digital product/experimentation",
    channel: "Boards & agencies",
};

export const SIGNAL_LABEL: Record<Signal, string> = {
    mx: "MX/LatAm OK",
    world: "Remote worldwide",
    agency: "Agency/EOR",
    restricted: "US/EU restricted",
    monitor: "Monitor",
    board: "Job board",
};