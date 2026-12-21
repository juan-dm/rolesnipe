/**
 * The search page's logic in one plain function: the typed words (`q`) are
 * parsed into facets (search-intent.ts), merged with the filters in the address
 * (explicit address filters win over what was parsed from the words), applied
 * to the jobs, and the leftover words searched as plain text. No database and
 * no React: tested in tests/public/search.test.ts.
 */
import { applyFilters, citiesOf, earlyCareer, inCity, parseFilters, type Filters, type PublicJob } from "./jobs";
import { matchesLeftover, parseIntent, type Intent } from "./search-intent";

type RawParams = Record<string, string | string[] | undefined>;

export type SearchResult = {
  q: string;
  intent: Intent;
  /** Only the filters in the address: what the filter form shows as ticked. */
  addressFilters: Filters;
  /** The filters really applied: the address's filters, with the words' facets filling any gap. */
  filters: Filters;
  /** Facet kinds that the typed words named but an address filter overrode. */
  overridden: Set<string>;
  jobs: PublicJob[];
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function runSearch(allJobs: PublicJob[], raw: RawParams, today: string): SearchResult {
  const q = first(raw.q).slice(0, 200).trim();
  const early = earlyCareer(allJobs);
  const intent = parseIntent(q, citiesOf(early));
  const fromAddress = parseFilters(raw);
  const overridden = new Set<string>();

  const filters: Filters = { ...fromAddress };
  if (intent.levels.length > 0) {
    if (fromAddress.levels.length > 0) overridden.add("level");
    else filters.levels = intent.levels;
  }
  if (intent.language) {
    if (fromAddress.languages.length > 0) overridden.add("language");
    else filters.languages = [intent.language];
  }
  if (intent.modes.length > 0) {
    if (fromAddress.modes.length > 0) overridden.add("mode");
    else filters.modes = intent.modes;
  }
  if (intent.needsVisa) filters.needsVisa = true;

  let pool = early;
  if (intent.family) pool = pool.filter((job) => job.role_family === intent.family);
  if (intent.citySlug) pool = inCity(pool, intent.citySlug);
  const jobs = applyFilters(pool, filters, today).filter((job) => matchesLeftover(job, intent.leftover));
  return { q, intent, addressFilters: fromAddress, filters, overridden, jobs };
}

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
  for (const name of ["level", "lang", "mode"] as const) {
    for (const value of [raw[name]].flat()) if (value) params.append(name, value);
  }
  for (const name of ["year", "visa", "sort"] as const) {
    const value = first(raw[name]);
    if (value) params.set(name, value);
  }
  if (changes.job) params.set("job", String(changes.job));
  if (changes.limit) params.set("limit", String(changes.limit));
  const query = params.toString();
  return query ? `/search?${query}` : "/search";
}
