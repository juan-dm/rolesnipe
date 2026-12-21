/**
 * The search page's logic in one plain function: the filters in the address
 * are applied as hard filters (they are explicit choices), then the typed words
 * rank what is left (search-rank.ts). Words never become hidden filters: every
 * early-career job stays reachable, a word only moves jobs up or, for place and
 * level words, down into "partial matches". No database and no React: tested in
 * tests/public/search.test.ts.
 */
import { applyFilters, citiesOf, earlyCareer, parseFilters, sortJobs, type Filters, type PublicJob } from "./jobs";
import { parseQuery, queryWithout, rankJobs, type Query } from "./search-rank";

type RawParams = Record<string, string | string[] | undefined>;

export type SearchResult = {
  q: string;
  query: Query;
  /** The filters in the address: what the filter form shows as ticked. */
  addressFilters: Filters;
  /** How many jobs each typed concept matched on its own (0: nothing matches that word). */
  matchedBy: number[];
  /** Jobs matching every word, then (partial) jobs missing one place or level word. */
  jobs: PublicJob[];
  /** How many of `jobs` match every word; the rest are partial matches. */
  fullCount: number;
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function runSearch(allJobs: PublicJob[], raw: RawParams, today: string): SearchResult {
  const q = first(raw.q).slice(0, 200).trim();
  const early = earlyCareer(allJobs);
  const addressFilters = parseFilters(raw);
  const pool = applyFilters(early, addressFilters, today);
  const query = parseQuery(q, citiesOf(early).map((city) => city.name));
  if (query.concepts.length === 0) {
    return { q, query, addressFilters, matchedBy: [], jobs: pool, fullCount: pool.length };
  }
  const ranking = rankJobs(pool, query);
  // Best match first, unless the address asks for a sort (?sort=deadline|newest): then the same sort inside each group.
  const sortAsked = first(raw.sort) !== "";
  const full = ranking.full.map((ranked) => ranked.job);
  const partial = ranking.partial.map((ranked) => ranked.job);
  const jobs = sortAsked ? [...sortJobs(full, addressFilters.sort), ...sortJobs(partial, addressFilters.sort)] : [...full, ...partial];
  return { q, query, addressFilters, matchedBy: ranking.matchedBy, jobs, fullCount: full.length };
}

export { queryWithout };

const PAGE_SIZE = 30;
const MAX_LIMIT = 300;

/** How many results to show: 30, or ?limit=60 and so on up to 300. */
export function resultLimit(raw: RawParams): number {
  const asked = Number(first(raw.limit));
  return Number.isInteger(asked) && asked > PAGE_SIZE ? Math.min(asked, MAX_LIMIT) : PAGE_SIZE;
}

export const NEXT_LIMIT_STEP = PAGE_SIZE;

/** The selected job's id from ?job=, or null. */
export function selectedJobId(raw: RawParams): number | null {
  const id = Number(first(raw.job));
  return Number.isInteger(id) && id > 0 ? id : null;
}

type Changes = { q?: string; job?: number | null; limit?: number | null };

/**
 * A /search address: the current address's search text and filters with some
 * changes. Used for the tags' remove links, the cards' links (&job=<id>), the
 * Close link and "Show more". `job` and `limit` are dropped unless asked for,
 * because changing the search can leave the selected job out of the list.
 */
export function searchHref(raw: RawParams, changes: Changes = {}): string {
  const params = new URLSearchParams();
  const q = changes.q ?? first(raw.q);
  if (q.trim()) params.set("q", q.trim());
  for (const name of ["level", "lang", "mode", "role", "country", "city"] as const) {
    for (const value of [raw[name]].flat()) if (value) params.append(name, value);
  }
  for (const name of ["year", "visa", "sort", "closes"] as const) {
    const value = first(raw[name]);
    if (value) params.set(name, value);
  }
  if (changes.job) params.set("job", String(changes.job));
  if (changes.limit) params.set("limit", String(changes.limit));
  const query = params.toString();
  return query ? `/search?${query}` : "/search";
}
