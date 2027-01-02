"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
    SIGNALS, SIGNAL_LABEL, TIERS, TIER_LABEL,
    type ScanManifest, type Signal, type Tier,
} from "@/lib/job-scan/types";
import styles from "./job-scan.module.css";

type SortKey = "pri" | "company" | "tier" | "signal";

export default function JobScan({ manifest }: { manifest: ScanManifest }) {
    const [query, setQuery] = useState("");
    const [tierFilter, setTierFilter] = useState<Set<Tier>>(new Set());
    const [sigFilter, setSigFilter] = useState<Set<Signal>>(new Set());
    const [topOnly, setTopOnly] = useState(false);
    const [sortKey, setSortKey] = useState<SortKey>("pri");
    const [sortDir, setSortDir] = useState<1 | -1>(1);

    const entries = manifest.entries;

    const rows = useMemo(() => {
        const q = query.trim().toLowerCase();
        const filtered = entries.filter((e) =>
            (tierFilter.size === 0 || tierFilter.has(e.tier)) &&
            (sigFilter.size === 0 || sigFilter.has(e.signal)) &&
            (!topOnly || e.priority === 1) &&
            (q === "" || `${e.company} ${e.segment} ${e.roles} ${e.note} ${e.level}`.toLowerCase().includes(q)),
        );
        const dir = sortDir;
        return [...filtered].sort((a, b) => {
            if (sortKey === "pri") return (a.priority - b.priority) * dir || a.company.localeCompare(b.company);
            if (sortKey === "company") return a.company.localeCompare(b.company) * dir;
            if (sortKey === "tier") return a.tier.localeCompare(b.tier) * dir || a.company.localeCompare(b.company);
            return a.signal.localeCompare(b.signal) * dir || a.company.localeCompare(b.company);
        });
    }, [entries, query, tierFilter, sigFilter, topOnly, sortKey, sortDir]);

    function toggle<T>(set: Set<T>, value: T, apply: (next: Set<T>) => void) {
        const next = new Set(set);
        if (next.has(value)) next.delete(value); else next.add(value);
        apply(next);
    }

    function sortBy(key: SortKey) {
        if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
        else { setSortKey(key); setSortDir(1); }
    }

    function reset() {
        setQuery(""); setTierFilter(new Set()); setSigFilter(new Set()); setTopOnly(false);
        setSortKey("pri"); setSortDir(1);
    }

    const ariaSort = (key: SortKey) =>
        sortKey === key ? (sortDir === 1 ? "ascending" : "descending") : "none";

    return (
        <main className={styles.page}>
            <div className={styles.inner}>
                <header className={styles.head}>
                    <h1 className={styles.title}>LatAm Product / Data / AI Job Scan <span className={styles.star}>★</span></h1>
                    <p className={styles.sub}>
                        Senior growth/experimentation &amp; product data science · A/B frameworks built from scratch + GrowthBook ·
                        user-behavior modeling · gaming-analytics background. Contractor-from-Mexico · mid–senior (5+ yrs), AI dev open.
                    </p>
                    <p className={styles.sub}>Last scan: {manifest.scanDate} · {entries.length} entries · refreshed hourly from a live manifest.</p>
                </header>

                <div className={styles.controls}>
                    <input
                        className={styles.search}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search company, role, tech, note…"
                        aria-label="Search the job scan"
                    />
                    <div className={styles.chips} role="group" aria-label="Filter by tier">
                        {TIERS.map((t) => (
                            <button
                                key={t}
                                type="button"
                                className={`${styles.chip} ${tierFilter.has(t) ? styles.chipOn : ""}`}
                                aria-pressed={tierFilter.has(t)}
                                onClick={() => toggle(tierFilter, t, setTierFilter)}
                            >
                                {TIER_LABEL[t]}<span className={styles.chipN}>{entries.filter((e) => e.tier === t).length}</span>
                            </button>
                        ))}
                    </div>
                    <div className={styles.chips} role="group" aria-label="Filter by contractor signal">
                        {SIGNALS.map((s) => (
                            <button
                                key={s}
                                type="button"
                                className={`${styles.chip} ${sigFilter.has(s) ? styles.chipOn : ""}`}
                                aria-pressed={sigFilter.has(s)}
                                onClick={() => toggle(sigFilter, s, setSigFilter)}
                            >
                                {SIGNAL_LABEL[s]}<span className={styles.chipN}>{entries.filter((e) => e.signal === s).length}</span>
                            </button>
                        ))}
                    </div>
                    <div className={styles.chips}>
                        <button type="button" className={`${styles.chip} ${topOnly ? styles.chipOn : ""}`} aria-pressed={topOnly} onClick={() => setTopOnly((v) => !v)}>
                            ★ Top picks only
                        </button>
                        <button type="button" className={styles.chip} onClick={reset}>Reset</button>
                    </div>
                </div>

                <div className={styles.legend}>
                    <span><span className={`${styles.badge} ${styles.mx}`}>MX/LatAm OK</span> explicit Mexico/LatAm remote or contractor</span>
                    <span><span className={`${styles.badge} ${styles.world}`}>Remote worldwide</span> work-from-anywhere / global EOR</span>
                    <span><span className={`${styles.badge} ${styles.agency}`}>Agency/EOR</span> contractor placement channel</span>
                    <span><span className={`${styles.badge} ${styles.restricted}`}>US/EU restricted</span> remote but location-gated</span>
                    <span><span className={`${styles.badge} ${styles.monitor}`}>Monitor</span> no/rotating openings now</span>
                    <span><span className={`${styles.badge} ${styles.board}`}>Job board</span> scan daily</span>
                </div>

                <div className={styles.meta}>
                    <span>{rows.length} of {entries.length} shown</span>
                    <span>Click a column header to sort · ★ = strongest Mexico-contractor fit</span>
                </div>

                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <caption className={styles.srOnly}>
                            LatAm contractor-friendly data, analytics and AI roles, filterable by tier and contractor signal.
                        </caption>
                        <thead>
                            <tr>
                                <th scope="col" aria-sort={ariaSort("pri")}><button type="button" className={styles.thBtn} onClick={() => sortBy("pri")}>★</button></th>
                                <th scope="col" aria-sort={ariaSort("company")}><button type="button" className={styles.thBtn} onClick={() => sortBy("company")}>Company</button></th>
                                <th scope="col" aria-sort={ariaSort("tier")} className={styles.hideSm}><button type="button" className={styles.thBtn} onClick={() => sortBy("tier")}>Tier</button></th>
                                <th scope="col">Roles / focus</th>
                                <th scope="col" className={styles.hideSm}>Level</th>
                                <th scope="col" aria-sort={ariaSort("signal")}><button type="button" className={styles.thBtn} onClick={() => sortBy("signal")}>Signal</button></th>
                                <th scope="col" className={styles.hideSm}>Note</th>
                                <th scope="col">Links</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((e) => (
                                <tr key={e.company}>
                                    <td>{e.priority === 1 ? <span className={styles.star}>★</span> : e.priority === 2 ? <span aria-hidden="true">☆</span> : null}</td>
                                    <td><div className={styles.co}>{e.company}</div><div className={styles.seg}>{e.segment}</div></td>
                                    <td className={styles.hideSm}><span className={styles.tier}>{TIER_LABEL[e.tier]}</span></td>
                                    <td>{e.roles}</td>
                                    <td className={styles.hideSm}><span className={styles.lvl}>{e.level}</span></td>
                                    <td><span className={`${styles.badge} ${styles[e.signal]}`}>{SIGNAL_LABEL[e.signal]}</span></td>
                                    <td className={styles.hideSm}><span className={styles.note}>{e.note}</span></td>
                                    <td className={styles.links}>
                                        <a href={e.applyUrl} target="_blank" rel="noopener noreferrer">Apply ↗</a>
                                        <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {rows.length === 0 && <div className={styles.empty}>No matches. Try clearing filters.</div>}
                </div>

                <div className={styles.foot}>
                    <p><b>How to read this:</b> “MX/LatAm OK” and “Remote worldwide” are the actionable contractor targets; “Agency/EOR” are placement channels that contract to US/global clients; “US/EU restricted” are lower priority unless they open LatAm; “Monitor” have no current opening but fit the profile; “Job board” rows are daily-scan sources. Apply links go to the employer careers page (or a labeled search for unverified targets). Salary/level figures are aggregator snapshots — confirm on the employer page before applying. Beware fake listings on aggregators.</p>
                    <p><b>Profile &amp; targeting:</b> senior product/growth data scientist — extensive A/B testing (built frameworks from scratch; GrowthBook and similar tools), user-behavior modeling, gaming analytics. Tier-3 experimentation/growth roles are a <i>direct fit, not a pivot</i>. Differentiator: experimentation-platform engineering — target the vendors (PostHog, GrowthBook, Statsig, Eppo/Datadog, Amplitude, VWO, AB Tasty, Kameleoon) and Staff/Lead “experimentation” roles, not just analyst seats.</p>
                    <Link className={styles.back} href="/stepanoskin">← Back to Stepan Oskin</Link>
                </div>
            </div>
        </main>
    );
}