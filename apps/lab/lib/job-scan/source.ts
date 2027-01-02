// Mutable scan manifest hosted as a secret gist, updated by the scheduled scan job.
// The page revalidates hourly (ISR); getJobScan() falls back to the bundled seed on failure.
// Gist: https://gist.github.com/stepan-o/043b522c0b7504800f9efa645e85caf0
// Update procedure: docs/stepanoskin/job-scan/SCAN_PROCEDURE.md
export const SOURCE_URL =
    "https://gist.githubusercontent.com/stepan-o/043b522c0b7504800f9efa645e85caf0/raw/job-scan.json";