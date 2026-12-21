/**
 * Extra numbers for one company's page, on top of statsOf (lib/public/jobs.ts):
 * the countries its open roles are in and the earliest upcoming deadline.
 * Pure functions, tested in tests/public/company-stats.test.ts.
 */
import type { PublicJob } from "./jobs";

export type CountryCount = { code: string; count: number };

/** Countries of the jobs, most jobs first (then by code). A job in two countries counts for both. */
export function countriesOf(jobs: PublicJob[]): CountryCount[] {
  const counts = new Map<string, number>();
  for (const job of jobs) for (const code of new Set(job.countries)) counts.set(code, (counts.get(code) ?? 0) + 1);
  return [...counts].map(([code, count]) => ({ code, count })).sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
}

/**
 * The soonest deadline among the jobs, with its job; null if none states one.
 * The page's jobs are already stripped of passed deadlines (getPublicJobs), so no "today" is needed.
 */
export function earliestDeadline(jobs: PublicJob[]): { date: string; title: string } | null {
  let best: { date: string; title: string } | null = null;
  for (const job of jobs) {
    if (job.deadline !== null && (best === null || job.deadline < best.date)) best = { date: job.deadline, title: job.title };
  }
  return best;
}

export const COUNTRY_NAMES: Record<string, string> = { GB: "United Kingdom", ES: "Spain", DE: "Germany", FR: "France", NL: "Netherlands" };
