/**
 * The homepage "Can I apply?" checker's maths. It reuses checkEligibility (the
 * same ✓/✗/? logic as the job cards) and adds one thing the profile can't
 * hold: "I need a visa". No React, no database: tested in tests/public/can-apply.test.ts.
 *
 * Three groups, counted apart: postings that say yes, unclear ones, and postings
 * that rule you out. The job cards are stricter (✓ needs the year and
 * the languages both stated); almost no posting states both, so here one is enough.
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

/** Has the visitor told us anything yet? Until then there is nothing to compare. */
export function hasAnswers(input: CheckInput): boolean {
  return input.gradYear !== null || input.languages.length > 0 || input.needsVisa;
}

/**
 * "yes": the posting asks for the visitor's year or languages, and for nothing they
 * don't have. "unknown": we found no answer in it, or it asks for something the visitor
 * hasn't told us. "no": it rules them out. Someone who needs a visa needs a posting that
 * offers one, so then only the posting's word on that counts, and silence is never a yes.
 */
export function markFor(input: CheckInput, job: CheckJob): Mark {
  const { overall, criteria } = checkEligibility({ ...EMPTY_PROFILE, grad_year: input.gradYear, languages: input.languages }, job);
  if (overall === "no") return "no";
  if (input.needsVisa) return job.visa_sponsorship === "not_stated" ? "unknown" : job.visa_sponsorship;
  const asksUntold =
    (input.languages.length === 0 && job.languages_required.length > 0) ||
    (input.gradYear === null && (job.grad_year_min !== null || job.grad_year_max !== null));
  if (asksUntold) return "unknown";
  return criteria.some((item) => item.key !== "visa" && item.mark === "yes") ? "yes" : "unknown";
}

export type Tally = { key: string; label: string; count: number };

export type CheckResult = {
  total: number;
  /** Everything that isn't ruled out: saysYes + unclear. It's what the search link shows. */
  possible: number;
  saysYes: number;
  unclear: number;
  /** Of the possible ones, how many ask for a language, and how many name a graduation year. */
  askLanguage: number;
  askYear: number;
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
  const saysYes = kept.filter((job) => markFor(input, job) === "yes").length;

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
    saysYes,
    unclear: kept.length - saysYes,
    askLanguage: kept.filter((job) => job.languages_required.length > 0).length,
    askYear: kept.filter((job) => job.grad_year_min !== null || job.grad_year_max !== null).length,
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
