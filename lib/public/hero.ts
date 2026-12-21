/**
 * Which job and which companies the homepage shows off. Plain functions, no
 * React or database: tested in tests/public/hero.test.ts.
 */
import { earlyCareer, ROLES, type PublicJob } from "./jobs";

/** How much of the "can I apply?" story a job tells: one point per stated fact. */
export function eligibilityScore(job: PublicJob): number {
  return (
    (job.deadline ? 1 : 0) +
    (job.grad_year_min !== null && job.grad_year_max !== null ? 1 : 0) +
    (job.languages_required.length > 0 ? 1 : 0) +
    (job.visa_sponsorship !== "not_stated" ? 1 : 0)
  );
}

/**
 * The job for the hero card: the early-career job with the most facts stated
 * (ties: the sooner deadline, then the lower id, so the pick is stable between
 * page builds). Needs a city; null if there is none.
 */
export function pickHeroJob(jobs: PublicJob[]): PublicJob | null {
  const families = new Set<string>(ROLES.map((role) => role.family));
  const candidates = earlyCareer(jobs).filter((job) => families.has(job.role_family) && job.cities.length > 0);
  candidates.sort(
    (a, b) =>
      eligibilityScore(b) - eligibilityScore(a) ||
      (a.deadline ?? "9999-12-31").localeCompare(b.deadline ?? "9999-12-31") ||
      a.id - b.id,
  );
  return candidates[0] ?? null;
}

export type CompanyCount = { slug: string; name: string; count: number };

/** The companies with the most early-career jobs, most first (ties by name). */
export function topCompanies(jobs: PublicJob[], limit: number): CompanyCount[] {
  const families = new Set<string>(ROLES.map((role) => role.family));
  const bySlug = new Map<string, CompanyCount>();
  for (const job of earlyCareer(jobs)) {
    if (!families.has(job.role_family)) continue;
    const found = bySlug.get(job.company_slug);
    if (found) found.count += 1;
    else bySlug.set(job.company_slug, { slug: job.company_slug, name: job.company_name, count: 1 });
  }
  return [...bySlug.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, limit);
}
