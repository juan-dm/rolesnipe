/**
 * The homepage "Can I apply?" checker's maths. It reuses checkEligibility (the
 * same ✓/✗/? logic as the job cards) and adds one thing the profile can't
 * hold: "I need a visa". No React, no database: tested in tests/public/can-apply.test.ts.
 *
 * A job counts as "possible" when it is a ✓ or a ? (the posting doesn't say
 * enough to rule you out) and only drops out on a ✗.
 */
import { EMPTY_PROFILE } from "../account/profile";
import { checkEligibility, type EligibilityJob, type Mark } from "./eligibility";
import { earlyCareer, isTechRole, ROLES, type PublicJob, type RoleFamily } from "./jobs";

/** What the widget ships to the browser for each job: only what the check reads. */
export type CheckJob = EligibilityJob & { role_family: RoleFamily };

export function toCheckJob(job: PublicJob): CheckJob {
  return {
    grad_year_min: job.grad_year_min,
    grad_year_max: job.grad_year_max,
    languages_required: job.languages_required,
    countries: job.countries,
    visa_sponsorship: job.visa_sponsorship,
    role_family: job.role_family,
  };
}

/** The early-career tech jobs, slimmed for the widget. */
export function checkJobs(jobs: PublicJob[]): CheckJob[] {
  return earlyCareer(jobs).filter(isTechRole).map(toCheckJob);
}

export type CheckInput = { gradYear: number | null; languages: string[]; needsVisa: boolean };

export const NO_INPUT: CheckInput = { gradYear: null, languages: [], needsVisa: false };

/** ✓ confirmed, ? possible (the posting doesn't say), ✗ ruled out. */
export function markFor(input: CheckInput, job: CheckJob): Mark {
  const verdict = checkEligibility({ ...EMPTY_PROFILE, grad_year: input.gradYear, languages: input.languages }, job);
  if (verdict.overall === "no") return "no";
  if (input.needsVisa) {
    if (job.visa_sponsorship === "no") return "no";
    if (job.visa_sponsorship === "not_stated") return "unknown";
  }
  return verdict.overall;
}

export type Tally = { key: string; label: string; count: number };

export type CheckResult = {
  total: number;
  /** Confirmed + possible: the headline number. */
  possible: number;
  confirmed: number;
  /** Possible only because the posting doesn't say. */
  unclear: number;
  /** Of the possible ones, how many say they sponsor visas (what /search?visa=1 shows). */
  sponsoring: number;
  byCountry: Tally[];
  byFamily: Tally[];
};

const COUNTRY_LABELS: Record<string, string> = { GB: "United Kingdom", ES: "Spain", DE: "Germany", FR: "France", NL: "Netherlands" };

// The role names are long for a narrow bar row.
const SHORT_ROLE_LABELS: Partial<Record<RoleFamily, string>> = { ai: "AI and machine learning", fde_solutions: "Solutions engineering" };

export function runCheck(input: CheckInput, jobs: CheckJob[]): CheckResult {
  const kept = jobs.filter((job) => markFor(input, job) !== "no");
  const confirmed = kept.filter((job) => markFor(input, job) === "yes").length;

  // A job in two countries counts in both rows, so the rows can add up to more than the headline.
  const byCountry = Object.keys(COUNTRY_LABELS)
    .map((code) => ({ key: code, label: COUNTRY_LABELS[code], count: kept.filter((job) => job.countries.includes(code)).length }))
    .sort((a, b) => b.count - a.count);
  const byFamily = ROLES.filter((role) => isTechRole({ role_family: role.family })).map((role) => ({ key: role.family, label: SHORT_ROLE_LABELS[role.family] ?? role.label, count: kept.filter((job) => job.role_family === role.family).length })).sort(
    (a, b) => b.count - a.count,
  );

  return {
    total: jobs.length,
    possible: kept.length,
    confirmed,
    unclear: kept.length - confirmed,
    sponsoring: kept.filter((job) => job.visa_sponsorship === "yes").length,
    byCountry,
    byFamily,
  };
}

/** The /search address with the same filters (the search page's URL contract: group, year, lang, visa). */
export function searchHref(input: CheckInput): string {
  const params = new URLSearchParams({ group: "tech" });
  if (input.gradYear !== null) params.set("year", String(input.gradYear));
  for (const code of input.languages) params.append("lang", code);
  if (input.needsVisa) params.set("visa", "1");
  return `/search?${params.toString()}`;
}
