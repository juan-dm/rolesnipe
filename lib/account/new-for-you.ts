/**
 * "New for you this week": which jobs were first seen in the last 7 days and
 * fit a profile. Plain functions with no database and no React, tested in
 * tests/account/new-for-you.test.ts. The page (app/saved/NewThisWeek.tsx) picks
 * the week's jobs on the server; the browser matches them to the signed-in
 * user's own profile, so the profile never leaves the browser and the server
 * (and Gemini) never see it.
 */
import { applyFilters, earlyCareer, NO_FILTERS, type PublicJob } from "../public/jobs";
import type { Profile } from "./profile";

export const NEW_DAYS = 7;
/** How many the page shows before "Show all". */
export const FIRST_SHOWN = 5;
/** The most jobs the server sends to the browser, newest first. */
export const MAX_SENT = 200;

/** Early-career jobs first seen within the last NEW_DAYS days of `now`, newest first, at most MAX_SENT. */
export function seenThisWeek(jobs: PublicJob[], now: Date): PublicJob[] {
  const since = now.getTime() - NEW_DAYS * 24 * 60 * 60 * 1000;
  return earlyCareer(jobs)
    .filter((job) => new Date(job.first_seen_at).getTime() >= since)
    .sort((a, b) => new Date(b.first_seen_at).getTime() - new Date(a.first_seen_at).getTime() || a.id - b.id)
    .slice(0, MAX_SENT);
}

/** True when the profile has nothing filled in, so every job would match. */
export function profileIsEmpty(profile: Profile): boolean {
  return (
    profile.grad_year === null &&
    profile.languages.length === 0 &&
    profile.countries.length === 0 &&
    profile.role_families.length === 0
  );
}

/**
 * Jobs that fit the profile, newest first. Same rules as the site's filters
 * for graduation year and languages (a job that states nothing stays in), plus:
 * the job is in one of the profile's countries, and its role family is one of
 * the profile's. An empty list in the profile means "any" for that field.
 * `today` is "YYYY-MM-DD".
 */
export function matchProfile(jobs: PublicJob[], profile: Profile, today: string): PublicJob[] {
  const filtered = applyFilters(
    jobs,
    { ...NO_FILTERS, gradYear: profile.grad_year, languages: profile.languages, sort: "newest" },
    today,
  );
  return filtered.filter((job) => {
    if (profile.countries.length > 0 && !job.countries.some((code) => profile.countries.includes(code))) return false;
    if (profile.role_families.length > 0 && !profile.role_families.includes(job.role_family)) return false;
    return true;
  });
}
