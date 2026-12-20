/**
 * The site-wide numbers on the homepage, counted from the same early-career
 * jobs every other page uses, so they can't disagree with the lists.
 * Plain functions, no database or React: tested in tests/public/home.test.ts.
 */
import { earlyCareer, ROLES, type PublicJob } from "./jobs";

export type SiteFigures = {
  /** Open internships, graduate and junior roles in the six browsable role families. */
  open: number;
  /** Companies with at least one of them. */
  companies: number;
  /** Countries those jobs are in. */
  countries: number;
};

export function siteFigures(jobs: PublicJob[]): SiteFigures {
  // Only the six roles that have a page, so the big numbers add up to the role table under them.
  const families = new Set<string>(ROLES.map((role) => role.family));
  const early = earlyCareer(jobs).filter((job) => families.has(job.role_family));
  return {
    open: early.length,
    companies: new Set(early.map((job) => job.company_id)).size,
    countries: new Set(early.flatMap((job) => job.countries)).size,
  };
}

/** 1234 → "1,234". Fixed locale so the server page and the browser animation print the same text. */
export function formatCount(n: number): string {
  return n.toLocaleString("en-GB");
}
