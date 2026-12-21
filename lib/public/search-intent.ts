/**
 * Turns the words typed in the search box ("SWE internship in Berlin") into
 * facets: a role family, a level, a city, a language, "needs a visa", a way of
 * working. Plain keyword tables, no AI: the same words always give the same
 * answer, and the page shows what it understood as removable tags so nothing
 * feels like magic. Words that match nothing are "leftover" and are searched
 * as plain text (title, company, stack, city). No database and no React in
 * here, so it is tested on its own (tests/public/search-intent.test.ts).
 */
import { CITY_ALIASES } from "./cities";
import { LANGUAGE_NAMES, ROLES, type Level, type PublicJob, type RoleFamily, type WorkMode } from "./jobs";

export type FacetKind = "role" | "level" | "city" | "language" | "visa" | "mode";

/** One thing the parser understood: the tag text and which typed words it came from. */
export type Facet = { kind: FacetKind; label: string; words: number[] };

export type Intent = {
  family?: RoleFamily;
  levels: Level[];
  citySlug?: string;
  language?: string;
  needsVisa: boolean;
  modes: WorkMode[];
  /** Words that matched nothing: searched as plain text. */
  leftover: string[];
  facets: Facet[];
  /** The typed words, split on spaces (the facets' `words` are positions in this list). */
  words: string[];
};

type CityName = { slug: string; name: string };

/** Lower case, no accents, letters and digits only: "Zürich," → "zurich". */
function fold(word: string): string {
  return word
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

// Role keywords, checked in this order: the specific families first, because
// "solutions engineer" and "data engineer" also contain the generic word
// "engineer" (software engineering). Multi-word phrases are written with spaces.
const FAMILY_WORDS: [RoleFamily, string[]][] = [
  ["fde_solutions", ["forward deployed", "forward deployed engineer", "solutions engineer", "solutions engineering", "solution engineer", "solutions", "fde"]],
  ["ai", ["machine learning", "artificial intelligence", "ai", "ml", "llm"]],
  ["data", ["data science", "data scientist", "data", "analytics", "analyst"]],
  ["product", ["product", "design", "designer", "ux"]],
  ["growth_gtm", ["growth", "sales", "marketing", "gtm"]],
  ["swe", ["swe", "software", "engineer", "engineers", "engineering", "developer", "developers", "dev", "backend", "frontend", "fullstack"]],
];

const LEVEL_WORDS: [Level, string[]][] = [
  ["intern", ["intern", "interns", "internship", "internships", "placement", "placements", "stage", "stages", "stagiaire", "praktikum", "praktikant", "practicas", "werkstudent"]],
  ["graduate", ["graduate", "graduates", "grad", "grads"]],
  ["junior", ["junior", "juniors"]],
];

const MODE_WORDS: [WorkMode, string[]][] = [
  ["remote", ["remote"]],
  ["hybrid", ["hybrid"]],
  ["onsite", ["onsite", "on site", "in office"]],
];

const VISA_WORDS = ["visa", "visas", "sponsor", "sponsors", "sponsorship", "sponsored"];

const LANGUAGE_BY_NAME: Record<string, string> = { english: "en", german: "de", french: "fr", spanish: "es", dutch: "nl" };

/** Filler words: understood as nothing and never searched for. */
const STOPWORDS = new Set([
  "in", "at", "near", "for", "with", "a", "an", "the", "and", "or", "of", "to", "only", "speaking", "based",
  "job", "jobs", "role", "roles", "position", "positions", "opportunity", "opportunities", "programme", "program", "programs", "programmes",
  "scheme", "schemes", "entry", "level", "early", "career", "careers", "tech", "need", "needs", "i",
]);

/** The word before a facet that belongs to it ("in Berlin", "with visa"), so removing the tag removes it too. */
const LEAD_IN = new Set(["in", "at", "near", "with", "for", "need", "needs"]);

export function parseIntent(query: string, cities: CityName[]): Intent {
  const words = query.trim().split(/\s+/).filter(Boolean);
  const folded = words.map(fold);
  const used = new Set<number>();
  const facets: Facet[] = [];

  /** Finds a phrase (list of folded words) in unused words; returns its positions or null. */
  function find(phrase: string[]): number[] | null {
    for (let start = 0; start + phrase.length <= folded.length; start++) {
      const positions = phrase.map((_, offset) => start + offset);
      if (positions.every((at, offset) => folded[at] === phrase[offset] && !used.has(at))) return positions;
    }
    return null;
  }

  /** Takes every occurrence of any of the phrases (longest first). */
  function takeAll(phrases: string[]): number[] {
    const taken: number[] = [];
    const ordered = phrases.map((text) => text.split(" ").map(fold)).sort((a, b) => b.length - a.length);
    for (const phrase of ordered) {
      for (let found = find(phrase); found; found = find(phrase)) {
        for (const at of found) used.add(at);
        taken.push(...found);
      }
    }
    return taken;
  }

  /** Adds the lead-in word just before the first taken word, when it is free. */
  function withLeadIn(taken: number[]): number[] {
    const before = Math.min(...taken) - 1;
    if (before >= 0 && !used.has(before) && LEAD_IN.has(folded[before])) {
      used.add(before);
      return [before, ...taken];
    }
    return taken;
  }

  // Languages first: "in english", "english only", "german speaking" or just "english".
  let language: string | undefined;
  for (const [name, code] of Object.entries(LANGUAGE_BY_NAME)) {
    const taken = takeAll([name]);
    if (taken.length === 0 || language) continue;
    language = code;
    const extra = [find(["only"]), find(["speaking"])].flatMap((hit) => (hit && Math.abs(hit[0] - taken[0]) === 1 ? hit : []));
    for (const at of extra) used.add(at);
    facets.push({ kind: "language", label: `${LANGUAGE_NAMES[code]} only`, words: withLeadIn([...taken, ...extra]) });
  }

  // Another language's spelling ("München", "Wien", "Köln"): the typed word names a city we list under its usual name.
  let citySlug: string | undefined;
  for (const [alias, canonical] of Object.entries(CITY_ALIASES)) {
    if (alias === canonical) continue;
    const city = cities.find((candidate) => candidate.slug === canonical);
    const found = city && find(alias.split("-").map(fold));
    if (!city || !found) continue;
    for (const at of found) used.add(at);
    citySlug = city.slug;
    facets.push({ kind: "city", label: city.name, words: withLeadIn(found) });
    break;
  }

  // Cities from the jobs: the longest names first, so "Frankfurt am Main" beats "Frankfurt".
  const byLength = [...cities].sort((a, b) => b.name.split(/[\s-]+/).length - a.name.split(/[\s-]+/).length);
  for (const city of byLength) {
    if (citySlug) break;
    const found = find(city.name.split(/[\s-]+/).map(fold).filter(Boolean));
    if (!found) continue;
    for (const at of found) used.add(at);
    citySlug = city.slug;
    facets.push({ kind: "city", label: city.name, words: withLeadIn(found) });
    break;
  }

  const visaWords = takeAll(VISA_WORDS);
  const needsVisa = visaWords.length > 0;
  if (needsVisa) facets.push({ kind: "visa", label: "Needs visa sponsorship", words: withLeadIn(visaWords) });

  const modes: WorkMode[] = [];
  for (const [mode, phrases] of MODE_WORDS) {
    const taken = takeAll(phrases);
    if (taken.length === 0) continue;
    modes.push(mode);
    facets.push({ kind: "mode", label: mode === "onsite" ? "On site" : mode[0].toUpperCase() + mode.slice(1), words: taken });
  }

  const levels: Level[] = [];
  for (const [level, phrases] of LEVEL_WORDS) {
    const taken = takeAll(phrases);
    if (taken.length === 0) continue;
    levels.push(level);
    facets.push({ kind: "level", label: level === "intern" ? "Internship" : level === "graduate" ? "Graduate" : "Junior", words: taken });
  }

  // Role: every family's words are taken (so "data engineer" leaves no stray "engineer"),
  // the first family in the table's order wins.
  let family: RoleFamily | undefined;
  const roleWords: number[] = [];
  for (const [candidate, phrases] of FAMILY_WORDS) {
    const taken = takeAll(phrases);
    if (taken.length === 0) continue;
    family ??= candidate;
    roleWords.push(...taken);
  }
  if (family) facets.push({ kind: "role", label: ROLES.find((role) => role.family === family)?.label ?? family, words: roleWords });

  const leftover = folded.filter((word, at) => word !== "" && !used.has(at) && !STOPWORDS.has(word));
  return { family, levels, citySlug, language, needsVisa, modes, leftover, facets, words };
}

/** The search text with one facet's words taken out (for the tag's "remove" link). */
export function queryWithout(intent: Intent, facet: Facet): string {
  const gone = new Set(facet.words);
  return intent.words.filter((_, at) => !gone.has(at)).join(" ");
}

/** The search text with one leftover word taken out. */
export function queryWithoutWord(intent: Intent, word: string): string {
  const at = intent.words.findIndex((typed) => fold(typed) === word);
  return intent.words.filter((_, index) => index !== at).join(" ");
}

/** Leftover words match as plain substrings of title, company, stack and city; every word must match. */
export function matchesLeftover(job: PublicJob, leftover: string[]): boolean {
  if (leftover.length === 0) return true;
  const text = [job.title, job.company_name, ...job.stack, ...job.cities, job.location ?? ""].join(" ");
  const haystack = text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  return leftover.every((word) => haystack.includes(word));
}
