/** The list on /companies: every company with at least one shown job, and how many it has. */
import type { PublicJob } from "./jobs";

export type ListedCompany = { slug: string; name: string; roles: number };

/** Most open roles first, then A to Z. `jobs` are the shown jobs (early-career, deadline not passed). */
export function listedCompanies(jobs: PublicJob[]): ListedCompany[] {
  const bySlug = new Map<string, ListedCompany>();
  for (const job of jobs) {
    const company = bySlug.get(job.company_slug);
    if (company) company.roles += 1;
    else bySlug.set(job.company_slug, { slug: job.company_slug, name: job.company_name, roles: 1 });
  }
  return [...bySlug.values()].sort((a, b) => b.roles - a.roles || a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}
