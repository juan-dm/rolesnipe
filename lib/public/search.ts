/**
 * The search page's logic in one plain function: the filters in the address
 * are applied as hard filters (they are explicit choices), then the typed words
 * rank what is left (search-rank.ts). Words never become hidden filters: every
 * early-career job stays reachable, a word only moves jobs up or, for place and
 * level words, down into "partial matches". No database and no React: tested in
 * tests/public/search.test.ts.
 */
import { applyFilters, citiesOf, earlyCareer, parseFilters, shownGroup, sortJobs, type Filters, type PublicJob, type RoleGroup } from "./jobs";
import { ALIAS_WORDS, closestJobs, editDistance, fold, isSwap, parseQuery, queryWithout, rankJobs, type DescriptionScores, type Query } from "./search-rank";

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
  /** When nothing matched: the typed text with misspelt words corrected, if that finds roles ("gtm managr" → "gtm manager"). */
  suggestion: string | null;
  /** When nothing matched: roles that fit at least one word, best first. Not part of `jobs`. */
  closest: PublicJob[];
};

type Vocab = { counts: Map<string, number>; words: Set<string> };
const vocabs = new WeakMap<PublicJob[], Vocab>();
// The cached job list may arrive as a new array on every request, so the last vocabulary is also kept by a cheap key (count + sum of ids).
let lastVocab: { key: string; vocab: Vocab } | null = null;

/** Every word the jobs use in a title, company, city or stack, with how often (to tell a typo from a real word, and to correct one). */
function vocabOf(jobs: PublicJob[]): Vocab {
  const known = vocabs.get(jobs);
  if (known) return known;
  const key = `${jobs.length}:${jobs.reduce((sum, job) => sum + job.id, 0)}`;
  if (lastVocab?.key === key) {
    vocabs.set(jobs, lastVocab.vocab);
    return lastVocab.vocab;
  }
  const counts = new Map<string, number>();
  for (const job of jobs) {
    const seen = new Set<string>();
    for (const text of [job.title, job.company_name, ...job.cities, ...job.stack]) {
      for (const word of fold(text).split(/[^a-z0-9]+/)) if (word.length >= 2) seen.add(word);
    }
    for (const word of seen) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const vocab = { counts, words: new Set(counts.keys()) };
  vocabs.set(jobs, vocab);
  lastVocab = { key, vocab };
  return vocab;
}

/** The closest known word to a misspelt one: a swap or one slip (two in long words), most used first. */
function closestWord(typed: string, vocab: Vocab): string | null {
  if (typed.length < 3) return null;
  const allowed = typed.length >= 7 ? 2 : 1;
  let best: { word: string; distance: number; count: number } | null = null;
  const consider = (word: string, count: number) => {
    if (word === typed || Math.abs(word.length - typed.length) > allowed) return;
    const distance = isSwap(typed, word) ? 1 : editDistance(typed, word);
    // Typists seldom miss the first letter: demand it for short words.
    if (distance > allowed || (typed.length <= 5 && word[0] !== typed[0] && !isSwap(typed, word))) return;
    if (!best || distance < best.distance || (distance === best.distance && count > best.count)) best = { word, distance, count };
  };
  for (const [word, count] of vocab.counts) consider(word, count);
  for (const word of ALIAS_WORDS) consider(word, 1000);
  return best ? (best as { word: string }).word : null;
}

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// Every part of a /search address that changes what it shows.
const ADDRESS_PARTS = ["q", "group", "level", "year", "lang", "visa", "mode", "role", "country", "city", "closes", "sort", "job", "limit", "page"];

/**
 * The address the page works with. Plain /search opens on tech roles, written
 * out as group=tech so that every link on the page carries it. An address that
 * already asks for something is left alone: a link shared before groups existed
 * must keep showing the same jobs.
 */
export function openingAddress(raw: RawParams): RawParams {
  return ADDRESS_PARTS.some((name) => first(raw[name]) !== "") ? raw : { ...raw, group: "tech" };
}

/** What a "Sort by" list offers: [value in the address, label] for each order, and the one in use. */
export type SortChoice = { options: [string, string][]; chosen: string };

/**
 * The orders to offer for this address. With typed text the usual order is best
 * match; without it, deadline. The usual order's value is always empty: a form
 * sends its lists on every submit, so "sort=deadline" as the default would
 * switch best match off as soon as someone ticked any filter.
 */
export function sortChoice(raw: RawParams): SortChoice {
  const asked = first(raw.sort);
  if (first(raw.q).trim() === "") return { options: [["", "Deadline"], ["newest", "Newest"]], chosen: asked === "newest" ? asked : "" };
  return {
    options: [["", "Best match"], ["deadline", "Deadline"], ["newest", "Newest"]],
    chosen: asked === "deadline" || asked === "newest" ? asked : "",
  };
}

/** The typed text as the search reads it: the page asks the database about descriptions with this before running the search. */
export function parseSearchQuery(allJobs: PublicJob[], raw: RawParams): Query {
  const early = earlyCareer(allJobs);
  return parseQuery(first(raw.q).slice(0, 200).trim(), citiesOf(early).map((city) => city.name), vocabOf(allJobs).words);
}

/**
 * `descriptions`: optional scores from the description search
 * (description-scores.ts); without them, the words are matched on titles and fields only.
 * `suggest` is off for the inner re-run that checks a suggestion.
 */
export function runSearch(allJobs: PublicJob[], raw: RawParams, today: string, descriptions?: DescriptionScores, suggest = true): SearchResult {
  const q = first(raw.q).slice(0, 200).trim();
  const early = earlyCareer(allJobs);
  const addressFilters = parseFilters(raw);
  const pool = applyFilters(early, addressFilters, today);
  const query = parseSearchQuery(allJobs, raw);
  if (query.concepts.length === 0) {
    return { q, query, addressFilters, matchedBy: [], jobs: pool, fullCount: pool.length, suggestion: null, closest: [] };
  }
  const ranking = rankJobs(pool, query, descriptions);
  // Best match first, unless the address asks for a sort (?sort=deadline|newest): then the same sort inside each group.
  const sortAsked = sortChoice(raw).chosen !== "";
  const full = ranking.full.map((ranked) => ranked.job);
  const partial = ranking.partial.map((ranked) => ranked.job);
  const jobs = sortAsked ? [...sortJobs(full, addressFilters.sort), ...sortJobs(partial, addressFilters.sort)] : [...full, ...partial];
  const result: SearchResult = { q, query, addressFilters, matchedBy: ranking.matchedBy, jobs, fullCount: full.length, suggestion: null, closest: [] };
  if (jobs.length === 0 && suggest) {
    result.closest = closestJobs(pool, query, descriptions).map((ranked) => ranked.job);
    result.suggestion = suggestionFor(allJobs, raw, today, result);
  }
  return result;
}

/** Correct the words nothing matched; offered only if the corrected text finds roles. */
function suggestionFor(allJobs: PublicJob[], raw: RawParams, today: string, result: SearchResult): string | null {
  const vocab = vocabOf(allJobs);
  const words = [...result.query.words];
  let changed = false;
  result.query.concepts.forEach((concept, at) => {
    // Only a single plain word that matched nothing; places, levels and known aliases are not "misspelt".
    if (result.matchedBy[at] !== 0 || concept.at.length !== 1 || concept.alts[0].words.length !== 1) return;
    const fixed = closestWord(concept.alts[0].words[0], vocab);
    if (fixed) {
      words[concept.at[0]] = fixed;
      changed = true;
    }
  });
  if (!changed) return null;
  const text = words.join(" ");
  const again = runSearch(allJobs, { ...raw, q: text }, today, undefined, false);
  return again.jobs.length > 0 ? text : null;
}

export const GROUP_LABELS: Record<RoleGroup, string> = { tech: "Tech", growth: "Growth and sales" };

/** One tab above the results: how many roles this search finds in that group, and the address that shows them. */
export type GroupTab = { group: RoleGroup; label: string; count: number; href: string; current: boolean };

/** The two groups for the same words and filters. Switching drops the ticked roles, which belong to the other group. */
export function groupTabs(allJobs: PublicJob[], raw: RawParams, today: string, descriptions?: DescriptionScores): GroupTab[] {
  const current = shownGroup(parseFilters(raw));
  return (["tech", "growth"] as const).map((group) => ({
    group,
    label: GROUP_LABELS[group],
    count: runSearch(allJobs, { ...raw, role: undefined, group }, today, descriptions, false).jobs.length,
    href: searchHref(raw, { group }),
    current: group === current,
  }));
}

export { queryWithout };

const PAGE_SIZE = 30;
const MAX_LIMIT = 300;

/** How many results to show: 30, or ?limit=60 and so on up to 300. */
export function resultLimit(raw: RawParams): number {
  const asked = Number(first(raw.limit));
  return Number.isInteger(asked) && asked > PAGE_SIZE ? Math.min(asked, MAX_LIMIT) : PAGE_SIZE;
}

/** Show more within a block, then continue on a new page to keep rendering bounded. */
export function resultWindow(raw: RawParams, total: number) {
  const requestedPage = Number(first(raw.page));
  const lastPage = Math.max(1, Math.ceil(total / MAX_LIMIT));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 1 ? Math.min(requestedPage, lastPage) : 1;
  const start = (page - 1) * MAX_LIMIT;
  const limit = resultLimit(raw);
  const end = Math.min(start + limit, total);
  const next = end >= total ? null : limit === MAX_LIMIT
    ? { page: page + 1, limit: null }
    : { page, limit: Math.min(limit + PAGE_SIZE, MAX_LIMIT) };
  const previous = page > 1 ? { page: page - 1, limit: MAX_LIMIT } : null;
  return { page, start, end, keepLimit: limit > PAGE_SIZE ? limit : null, next, previous };
}

/** The selected job's id from ?job=, or null. */
export function selectedJobId(raw: RawParams): number | null {
  const id = Number(first(raw.job));
  return Number.isInteger(id) && id > 0 ? id : null;
}

type Changes = { q?: string; group?: RoleGroup; job?: number | null; limit?: number | null; page?: number };

/**
 * A /search address: the current address's search text and filters with some
 * changes. Used for the tags' remove links, the cards' links (&job=<id>), the
 * Close link and pagination. `job`, `limit` and `page` are dropped unless asked for,
 * because changing the search can leave the selected job out of the list. A new
 * `group` also drops the ticked roles.
 */
export function searchHref(raw: RawParams, changes: Changes = {}): string {
  const params = new URLSearchParams();
  const q = changes.q ?? first(raw.q);
  if (q.trim()) params.set("q", q.trim());
  const group = changes.group ?? first(raw.group);
  if (group) params.set("group", group);
  for (const name of ["level", "lang", "mode", "role", "country", "city"] as const) {
    if (name === "role" && changes.group) continue;
    for (const value of [raw[name]].flat()) if (value) params.append(name, value);
  }
  for (const name of ["year", "visa", "sort", "closes"] as const) {
    const value = first(raw[name]);
    if (value) params.set(name, value);
  }
  if (changes.job) params.set("job", String(changes.job));
  if (changes.limit) params.set("limit", String(changes.limit));
  if (changes.page && changes.page > 1) params.set("page", String(changes.page));
  const query = params.toString();
  return query ? `/search?${query}` : "/search";
}
