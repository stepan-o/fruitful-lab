import type { Metadata, Viewport } from "next";
import { getJobScan } from "@/lib/job-scan/data";
import JobScan from "./JobScan";

export const metadata: Metadata = {
    title: "Job Scan — LatAm Product/Data/AI Roles | Stepan Oskin",
    description:
        "A daily-refreshed scan of contractor-from-Mexico data science, analytics, AI and growth/experimentation roles across gaming, edutainment and digital product companies.",
    robots: { index: false, follow: false },
};

export const viewport: Viewport = {
    themeColor: "#0c0d0c",
    colorScheme: "dark",
    width: "device-width",
    initialScale: 1,
};

// Hourly ISR: the page picks up the scheduled scan's manifest updates without a redeploy.
export const revalidate = 3600;

export default async function JobScanPage() {
    const manifest = await getJobScan();
    return <JobScan manifest={manifest} />;
}