# Stepanoskin Job Scan

A daily-refreshed, public-but-noindex page of contractor-from-Mexico data science,
analytics, AI and growth/experimentation roles.

- Route: `https://www.fruitfulab.net/stepanoskin/job-scan` (public, `robots: noindex`).
- Audience/profile: senior growth/experimentation & product data science (5+ yrs),
  A/B frameworks built from scratch + GrowthBook, user-behavior modeling, gaming-analytics
  background. AI-dev roles may be more junior.

## Tiers

1. `gaming` — gaming analytics/DS, pure gaming studios, gaming adtech/analytics platforms.
2. `edutainment` — gamified learning (Duolingo, Novakid, etc.).
3. `product` — any digital product doing product dev via testing/analytics: experimentation
   platforms, remote-worldwide product companies, LatAm digital products, growth/experimentation roles.
4. `channel` — job boards and contractor staffing/EOR agencies.

## Contractor signal

`mx` (explicit Mexico/LatAm remote or contractor) · `world` (remote worldwide / global EOR) ·
`agency` (placement channel) · `restricted` (remote but US/EU-gated) · `monitor` (no/rotating
openings now) · `board` (daily-scan source). `priority` 1 = strongest Mexico-contractor fit.

## Architecture (auto-publish without daily git commits)

- `apps/lab/lib/job-scan/types.ts` — `JobEntry`, `ScanManifest`, tier/signal labels.
- `apps/lab/lib/job-scan/seed.ts` — bundled fallback dataset (also the initial manifest).
- `apps/lab/lib/job-scan/source.ts` — `SOURCE_URL`: the mutable manifest raw URL.
- `apps/lab/lib/job-scan/data.ts` — `getJobScan()` fetches `SOURCE_URL` with hourly ISR
  (`revalidate: 3600`), validates strictly (`parseManifest`), and falls back to `SEED` on any
  failure so the page never breaks. Mirrors `lib/tools/finance/data.ts`.
- `apps/lab/app/(stepanoskin)/stepanoskin/job-scan/page.tsx` — server page, `noindex`, hourly ISR.
- `.../job-scan/JobScan.tsx` + `job-scan.module.css` — filterable, sortable, accessible client UI.
- Nav: `BlockWord.tsx` (added `J` glyph + `JOB SCAN` label), `launcher-copy.ts` (6 locales),
  `StepanoskinLanding.tsx` destination.

The manifest lives in a **secret gist** (unlisted, reachable by raw URL):

- Gist: `https://gist.github.com/stepan-o/043b522c0b7504800f9efa645e85caf0`
- Raw: `https://gist.githubusercontent.com/stepan-o/043b522c0b7504800f9efa645e85caf0/raw/job-scan.json`

The scheduled scan updates the gist; the page picks up changes within an hour via ISR. No daily
commits to `master` and no redeploy are needed for content refreshes. Code changes to the page
itself follow the normal branch/PR workflow.

## Re-running the scan

See [SCAN_PROCEDURE.md](SCAN_PROCEDURE.md). A daily scheduled job runs it (host-only; requires the
host Qwen session to be active). It can also be run on demand.

## Verify

```bash
cd apps/lab
API_BASE_URL=http://localhost:8000 NODE_ENV=test npx jest __tests__/job-scan.test.ts
npm run lint
npm run build        # or: npm run floor:build  (low-memory machine)
```

Local page check (request network permission first): `npm run dev`, then open
`/stepanoskin/job-scan` at 320/390/768 and desktop; check filters, sorting, keyboard, reduced
motion, the `noindex` meta, and the nav link from `/stepanoskin`.