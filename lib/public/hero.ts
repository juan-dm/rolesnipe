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
 * What makes a job a good hero: the visa answer and the deadline are what the
 * product is for, so each counts double; a software, AI or data role adds one
 * because the page says "tech jobs". On 21 Dec no listing states both a
 * deadline and a visa answer, so the pick shows the most we really have.
 */
export function heroScore(job: PublicJob): number {
  const techRole = job.role_family === "swe" || job.role_family === "ai" || job.role_family === "data";
  return (
    eligibilityScore(job) +
    (job.visa_sponsorship !== "not_stated" ? 2 : 0) +
    (job.deadline ? 2 : 0) +
    (techRole ? 1 : 0)
  );
}

/**
 * The job for the hero card: the early-career job with the highest heroScore
 * (ties: the sooner deadline, then the lower id, so the pick is stable between
 * page builds). Needs a city; null if there is none.
 */
export function pickHeroJob(jobs: PublicJob[]): PublicJob | null {
  const families = new Set<string>(ROLES.map((role) => role.family));
  const candidates = earlyCareer(jobs).filter((job) => families.has(job.role_family) && job.cities.length > 0);
  candidates.sort(
    (a, b) =>
      heroScore(b) - heroScore(a) ||
      (a.deadline ?? "9999-12-31").localeCompare(b.deadline ?? "9999-12-31") ||
      a.id - b.id,
  );
  return candidates[0] ?? null;
}

/**
 * Companies a student would recognise, most recognisable first. Name recognition
 * is a stand-in for search demand until PostHog has real search data (decisions.md,
 * "Rotating hero job"); then this list is replaced by what people actually search.
 * Slugs that have no open early-career job right now are simply skipped.
 */
export const WELL_KNOWN = [
  "google", "amazon", "microsoft", "apple", "meta", "stripe", "palantir", "airbnb", "spotify", "revolut",
  "databricks", "datadog", "cloudflare", "figma", "deliveroo", "mistral-ai", "openai", "anthropic", "gitlab",
  "booking", "zalando", "n26", "monzo", "wise", "celonis", "doctolib", "wayve", "helsing", "hellofresh",
  "personio", "trade-republic", "qonto", "elastic", "back-market", "bitpanda", "raisin", "alan", "mollie",
] as const;

/** Role types the pool covers. One bucket each, so the pool is not ten software internships. */
function bucketOf(job: PublicJob): string | null {
  if (job.role_family === "swe") return job.level === "intern" ? "swe-intern" : "swe-graduate";
  if (job.role_family === "ai" || job.role_family === "data" || job.role_family === "product") return job.role_family;
  if (job.role_family === "fde_solutions") return "graduate-scheme";
  return null;
}

const byHero = (a: PublicJob, b: PublicJob) =>
  heroScore(b) - heroScore(a) || (a.deadline ?? "9999-12-31").localeCompare(b.deadline ?? "9999-12-31") || a.id - b.id;

/**
 * The jobs the homepage rotates through (the browser picks one per visit):
 * early-career jobs at well-known companies, spread over the popular role types,
 * the most fully-read job of each type first, one job per company. Rebuilt from
 * the open jobs every time the page regenerates, so a closed job drops out.
 * If well-known companies give fewer than `min` jobs, other tech jobs fill up.
 */
export function pickHeroPool(jobs: PublicJob[], limit = 12, min = 10): PublicJob[] {
  const families = new Set<string>(ROLES.map((role) => role.family));
  const usable = earlyCareer(jobs).filter((job) => families.has(job.role_family) && job.cities.length > 0 && bucketOf(job) !== null);
  const known = new Set<string>(WELL_KNOWN);

  const pool: PublicJob[] = [];
  const usedCompanies = new Set<string>();
  const fill = (candidates: PublicJob[], cap: number) => {
    const buckets = new Map<string, PublicJob[]>();
    for (const job of [...candidates].sort(byHero)) {
      const key = bucketOf(job) as string;
      buckets.set(key, [...(buckets.get(key) ?? []), job]);
    }
    // Round-robin: one job per bucket per round, so every role type gets in before any gets a second.
    let progressed = true;
    while (pool.length < cap && progressed) {
      progressed = false;
      for (const list of buckets.values()) {
        while (list.length > 0 && usedCompanies.has(list[0].company_slug)) list.shift();
        const next = list.shift();
        if (!next || pool.length >= cap) continue;
        pool.push(next);
        usedCompanies.add(next.company_slug);
        progressed = true;
      }
    }
  };
  fill(usable.filter((job) => known.has(job.company_slug)), limit);
  if (pool.length < min) fill(usable.filter((job) => !known.has(job.company_slug)), min);
  return pool;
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
