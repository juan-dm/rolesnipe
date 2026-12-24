/**
 * The public pages' reads. Each one is kept for up to 15 minutes
 * (`use cache`, Next.js Cache Components: node_modules/next/dist/docs/01-app/
 * 01-getting-started/08-caching.md), so a page view rarely hits the database
 * and the crawl's changes show up within 30 minutes. The pages then filter and
 * count in memory (lib/public/jobs.ts): a few hundred rows, not worth a
 * query per filter.
 */
import { cacheLife } from "next/cache";
import { readAll } from "../crawler/store";
import { createPublicClient } from "../supabase-public";
import { notExpired, type PublicJob } from "./jobs";

/**
 * How long a read is kept, in seconds. A board is read about once a day, in runs
 * 30 minutes apart, so asking every minute found almost nothing new.
 *
 * After 10 minutes the next visit still gets the kept copy and starts a fresh read
 * behind it. After 15 it is never served. A built page keeps its own copy by the
 * same rule, and a page is only rebuilt from a list under 10 minutes old. So the
 * worst case is 10 for the list + 15 for the page + 5 in the visitor's browser:
 * a change shows within 30 minutes.
 */
export const KEEP_FOR = { stale: 5 * 60, revalidate: 10 * 60, expire: 15 * 60 };

/**
 * Every open job in our five countries with a usable answer (the public_jobs
 * view), minus jobs whose deadline has passed: they are dropped here, once,
 * so every page's count and list agree.
 */
export async function getPublicJobs(): Promise<PublicJob[]> {
  "use cache";
  cacheLife(KEEP_FOR);
  const db = createPublicClient();
  const jobs = await readAll<PublicJob>("reading public_jobs", (from, to) =>
    db.from("public_jobs").select("*").order("id").range(from, to),
  );
  return notExpired(jobs, new Date().toISOString().slice(0, 10));
}

export type PublicCompany = {
  id: number;
  name: string;
  slug: string;
  website: string | null;
  category: string | null;
  countries: string[];
};

/** One company by its URL slug, or null. Only the columns a page shows (not `notes`). */
export async function getCompany(slug: string): Promise<PublicCompany | null> {
  "use cache";
  cacheLife(KEEP_FOR);
  const { data, error } = await createPublicClient()
    .from("companies")
    .select("id, name, slug, website, category, countries")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`reading the company: ${error.message}`);
  return (data as PublicCompany | null) ?? null;
}
