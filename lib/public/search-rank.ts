/**
 * Ranked text search over the public jobs. Plain code, no AI and no database:
 * the same words always give the same order, and it is tested on its own
 * (tests/public/search-rank.test.ts) and scored on labelled queries
 * (npm run search-eval, docs/decisions.md "Search rework").
 *
 * How it works, in plain words:
 *  1. The typed words are folded (lower case, no accents) and cut into
 *     "concepts": one word ("berlin") or a known phrase ("go to market").
 *     Filler words ("in", "the", "jobs") are dropped.
 *  2. Each concept can be written several ways (a synonym map: gtm = go to
 *     market = growth = sales ...) and may also stand for a job field (a role
 *     family, a level, a country, a way of working).
 *  3. A job's score for a concept is where it matches: the title counts most,
 *     then company and city, then stack, then the structured fields. Close
 *     spellings (typos) and word starts count a little less than exact words.
 *     Two typed words next to each other in the title ("ai content") earn a
 *     bonus over the same two words far apart.
 *  4. Jobs that match every concept come first. If a job misses only one
 *     "modifier" concept (a level, a city, remote, visa ...), or one word of a
 *     search of three or more, it still shows after them as a partial match,
 *     so a word can never hide real roles.
 *
 * The public view has no job descriptions (never exposed, decisions.md), so
 * "title above description" is: title above company, city, stack and the
 * structured answers.
 */
import { CITY_ALIASES } from "./cities";
import { citySlug, type Level, type PublicJob, type RoleFamily, type WorkMode } from "./jobs";

// --- Folding ---

/**
 * Lower case and no accents: "Zürich" → "zurich", "Straße" → "strasse". The
 * database function search_job_descriptions folds the same way (translate +
 * replace in supabase/migrations/20261221190000_*.sql): change both together.
 */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/ß/g, "ss");
}

/** Words of a folded text: letters, digits, + and # (so "c++" and "c#" survive). */
function wordsOf(text: string): string[] {
  return fold(text).match(/[a-z0-9+#]+/g) ?? [];
}

// --- The synonym map ---

type Meta = { family?: RoleFamily; level?: Level; country?: string; mode?: WorkMode; visa?: boolean; lang?: string; durationMonths?: number };
type Alias = { keys: string[]; alts: string[]; /** Looser neighbours: found, but ranked well below the close ones. */ related?: string[]; meta?: Meta };

/**
 * `keys` are things a student may type; `alts` are other ways the same thing is
 * written in job titles. Typing any key searches for the key and every alt (the
 * alts count a little less). Keys are also each other's alts. `meta` ties the
 * words to a structured field of the job.
 */
const ALIASES: Alias[] = [
  // Go-to-market
  { keys: ["gtm", "g2m", "go to market", "go-to-market"], alts: ["growth", "sales", "go to market", "gtm"], related: ["business development", "revenue", "commercial", "partnerships", "marketing"], meta: { family: "growth_gtm" } },
  { keys: ["growth"], alts: ["gtm", "go to market", "growth marketing", "demand generation", "acquisition"], meta: { family: "growth_gtm" } },
  { keys: ["sales", "vertrieb", "ventas", "vente", "verkauf", "commercial", "comercial"], alts: ["sales", "account executive", "sdr", "bdr", "business development", "inside sales", "vertrieb", "ventas"], meta: { family: "growth_gtm" } },
  { keys: ["sdr", "sales development representative", "sales development"], alts: ["sdr", "sales development representative", "sales development"], related: ["bdr", "business development representative", "business development", "outbound sales"], meta: { family: "growth_gtm" } },
  { keys: ["bdr", "business development representative", "business development"], alts: ["bdr", "business development representative", "business development"], related: ["sdr", "sales development representative", "sales development", "outbound sales"], meta: { family: "growth_gtm" } },
  { keys: ["marketing", "mercadotecnia"], alts: ["marketing"], related: ["growth", "content", "seo", "brand", "communications", "social media", "demand generation"], meta: { family: "growth_gtm" } },
  { keys: ["seo", "geo"], alts: ["search engine optimization", "seo"] },
  { keys: ["content", "contenido", "contenu", "inhalt"], alts: ["content marketing", "copywriting", "editorial", "social media"] },
  { keys: ["customer success", "csm"], alts: ["customer success manager", "customer support", "customer service", "customer experience", "account management"] },
  { keys: ["customer service", "customer support", "kundenservice", "atencion al cliente", "service client"], alts: ["customer success", "customer care", "support", "kundenservice", "customer support"] },
  { keys: ["founders associate", "founder's associate"], alts: ["founders office", "chief of staff", "strategy", "business operations", "generalist"] },
  { keys: ["eir", "entrepreneur in residence"], alts: ["entrepreneur in residence", "eir", "founders associate", "venture builder"] },
  { keys: ["finance", "finanzen", "finanzas", "financiero"], alts: ["finance", "financial", "accounting", "controlling"] },
  { keys: ["accountant", "accounting", "comptable", "comptabilite", "buchhalter", "buchhaltung", "contable", "contabilidad"], alts: ["accountant", "accounting", "finance", "bookkeeping"] },
  { keys: ["legal", "juridique", "juridico", "recht", "jurist"], alts: ["legal", "counsel", "compliance", "law"] },
  { keys: ["hr", "people", "recruiter", "recruiting", "recruitment", "talent"], alts: ["people", "talent acquisition", "recruiting", "human resources", "hr"] },
  { keys: ["strategy", "strategie", "estrategia", "strategie"], alts: ["strategy and operations", "business operations", "consulting", "corporate development"] },

  // AI and data
  { keys: ["ai", "ia", "ki", "artificial intelligence", "intelligence artificielle", "inteligencia artificial", "kunstliche intelligenz", "genai", "generative ai"], alts: ["ml", "machine learning", "llm", "deep learning", "artificial intelligence", "applied scientist", "research scientist", "nlp", "computer vision", "ai"], meta: { family: "ai" } },
  { keys: ["ml", "machine learning", "aprendizaje automatico", "apprentissage automatique", "maschinelles lernen"], alts: ["ai", "artificial intelligence", "deep learning", "applied scientist", "data science", "ml"], meta: { family: "ai" } },
  { keys: ["llm", "llms"], alts: ["large language model", "generative ai", "ai", "nlp"], meta: { family: "ai" } },
  { keys: ["data", "daten", "datos", "donnees"], alts: ["analytics", "business intelligence", "data science", "data analyst", "data engineer", "analytics engineer"], meta: { family: "data" } },
  { keys: ["data science", "data scientist", "ds"], alts: ["data science", "data scientist", "machine learning", "analytics", "statistics"], meta: { family: "data" } },
  { keys: ["analyst", "analista", "analyste", "analytiker"], alts: ["analytics", "analysis", "data analyst", "business analyst", "analista"] },
  { keys: ["bi", "business intelligence"], alts: ["analytics", "reporting", "dashboard", "data analyst"] },

  // Engineering
  { keys: ["swe", "sde", "software engineer", "software engineering", "software developer", "software development", "software entwickler", "softwareentwickler", "softwareentwicklung", "desarrollador", "ingeniero de software", "developpeur", "ingenieur logiciel", "software"], alts: ["software engineer", "software engineering", "software developer", "software development", "developer", "swe", "softwareentwickler", "softwareentwicklung", "engineer", "desarrollador", "developpeur"], meta: { family: "swe" } },
  { keys: ["developer", "dev", "entwickler", "developpeur", "desarrollador"], alts: ["software engineer", "software developer", "engineer", "entwickler", "developer"], meta: { family: "swe" } },
  { keys: ["programmer", "programming", "programador", "programadora", "programacion", "programmeur", "programmation", "programmierer", "programmierung", "programmeren"], alts: ["software engineer", "software engineering", "software developer", "developer", "engineer", "softwareentwickler", "desarrollador", "developpeur"], meta: { family: "swe" } },
  { keys: ["cybersecurity", "cyber security", "information security", "infosec", "it security", "ciberseguridad", "seguridad informatica", "cybersecurite", "securite informatique", "cybersicherheit", "it sicherheit", "informationssicherheit", "cyberbeveiliging"], alts: ["security", "cyber", "cybersecurity"] },
  { keys: ["flight control", "flight controls", "control de vuelo", "commande de vol", "flugsteuerung", "flugregelung", "gnc"], alts: ["flight control", "gnc", "avionics"] },
  { keys: ["backend", "back end"], alts: ["backend engineer", "server side", "back end", "api"], meta: { family: "swe" } },
  { keys: ["frontend", "front end"], alts: ["frontend engineer", "front end", "web", "ui", "react"], meta: { family: "swe" } },
  { keys: ["fullstack", "full stack"], alts: ["full stack", "fullstack", "software engineer", "web"], meta: { family: "swe" } },
  { keys: ["devops", "sre", "platform engineer", "infrastructure"], alts: ["devops", "site reliability", "platform", "infrastructure", "cloud"], meta: { family: "swe" } },
  { keys: ["k8s", "kubernetes"], alts: ["kubernetes", "k8s"] },
  { keys: ["js", "javascript"], alts: ["javascript", "js"], related: ["node", "typescript"] },
  { keys: ["ts", "typescript"], alts: ["typescript"], related: ["javascript"] },

  // Product, design and solutions
  { keys: ["pm", "apm", "product manager", "product management", "product owner", "producto", "produit"], alts: ["product manager", "product management", "apm", "product owner", "associate product", "pm"], meta: { family: "product" } },
  { keys: ["product"], alts: ["product manager", "product management", "product design", "product owner", "produkt"], meta: { family: "product" } },
  { keys: ["design", "designer", "ux", "ui", "diseno", "disenador"], alts: ["product design", "ux", "ui", "designer", "design", "brand design", "visual design"], meta: { family: "product" } },
  { keys: ["fde", "forward deployed", "forward deployed engineer"], alts: ["forward deployed engineer", "forward deployed", "solutions engineer", "solutions engineering", "customer engineer", "implementation", "fde"], meta: { family: "fde_solutions" } },
  { keys: ["solutions", "solutions engineer", "solution engineer", "sales engineer", "se"], alts: ["solutions engineer", "solutions engineering", "solution engineer", "sales engineer", "customer engineer", "technical consultant", "solutions architect"], meta: { family: "fde_solutions" } },
  { keys: ["soluciones", "losungen"], alts: ["solutions engineer", "solution engineer", "solution consultant", "solutions consultant", "solutions architect", "solutions"], meta: { family: "fde_solutions" } },
  { keys: ["consultor", "consultora", "consultoria", "berater", "beraterin", "beratung", "conseiller", "adviseur"], alts: ["consultant", "consulting"] },

  // Levels
  { keys: ["intern", "interns", "internship", "internships", "stage", "stagiaire", "praktikum", "praktikant", "praktikantin", "pflichtpraktikum", "practicas", "practica", "becario", "becaria", "beca", "becas", "pasante", "stagiair", "stage lopen", "stageplek", "placement", "placements", "co op", "coop"], alts: ["intern", "internship", "praktikum", "praktikant", "stage", "stagiaire", "practicas", "placement"], related: ["werkstudent", "working student", "trainee", "apprentice"], meta: { level: "intern" } },
  { keys: ["werkstudent", "werkstudentin", "werkstudenten", "working student", "working students", "student worker"], alts: ["werkstudent", "working student"], related: ["internship", "intern", "praktikum"] },
  { keys: ["alternance", "alternant", "apprentissage", "apprenticeship", "apprentice", "ausbildung", "duales studium"], alts: ["alternance", "apprentice", "apprenticeship", "ausbildung", "duales studium"] },
  { keys: ["graduate", "graduates", "grad", "grads", "new grad", "graduate scheme", "absolvent", "absolventen", "recien graduado", "graduado", "graduada", "graduados", "jeune diplome", "trainee"], alts: ["graduate", "new grad", "grad", "graduate programme", "graduate program", "trainee", "absolvent"], meta: { level: "graduate" } },
  { keys: ["junior", "juniors", "jr", "entry level", "entry-level", "berufseinsteiger", "nivel inicial"], alts: ["junior", "jr", "entry level", "associate"], meta: { level: "junior" } },

  // Ways of working, visa, language
  { keys: ["remote", "remoto", "teletravail", "homeoffice", "home office", "en remoto", "a distancia", "a distance", "thuiswerken"], alts: ["remote", "remoto", "work from home", "anywhere", "home office"], meta: { mode: "remote" } },
  { keys: ["hybrid", "hybride", "hibrido", "hibrida", "hybrides arbeiten", "hybride werken"], alts: ["hybrid", "hybride"], meta: { mode: "hybrid" } },
  { keys: ["onsite", "on site", "on-site", "in office", "presencial", "en presentiel", "sur site", "vor ort", "op locatie"], alts: ["onsite", "on site", "office"], meta: { mode: "onsite" } },
  { keys: ["visa", "visas", "sponsor", "sponsors", "sponsorship", "sponsored", "work permit", "right to work"], alts: ["visa", "sponsorship", "relocation", "work permit"], meta: { visa: true } },
  { keys: ["english", "ingles", "anglais", "englisch", "engels", "engelstalig"], alts: ["english"], meta: { lang: "en" } },
  { keys: ["german", "aleman", "allemand", "deutsch", "duits"], alts: ["german", "deutsch"], meta: { lang: "de" } },
  { keys: ["french", "frances", "francais", "franzosisch", "frans"], alts: ["french", "francais"], meta: { lang: "fr" } },
  { keys: ["spanish", "espanol", "castellano", "spanisch", "spaans"], alts: ["spanish", "espanol"], meta: { lang: "es" } },
  { keys: ["dutch", "neerlandais", "niederlandisch", "nederlands", "holandes"], alts: ["dutch", "nederlands"], meta: { lang: "nl" } },

  // Countries
  { keys: ["uk", "united kingdom", "england", "britain", "great britain", "reino unido", "royaume uni", "vereinigtes konigreich", "scotland"], alts: ["uk", "united kingdom", "england"], meta: { country: "GB" } },
  { keys: ["spain", "espana", "espagne", "spanien"], alts: ["spain", "espana"], meta: { country: "ES" } },
  { keys: ["germany", "deutschland", "alemania", "allemagne", "duitsland"], alts: ["germany", "deutschland"], meta: { country: "DE" } },
  { keys: ["france", "francia", "frankreich"], alts: ["france"], meta: { country: "FR" } },
  { keys: ["netherlands", "the netherlands", "holland", "nederland", "paises bajos", "pays bas", "niederlande"], alts: ["netherlands", "holland", "nederland"], meta: { country: "NL" } },
];

/** Filler words: understood as nothing and never searched for. */
const STOPWORDS = new Set([
  "in", "at", "near", "for", "with", "a", "an", "the", "and", "or", "of", "to", "only", "based", "from", "i", "need", "needs", "want", "looking",
  "job", "jobs", "role", "roles", "position", "positions", "opportunity", "opportunities", "programme", "program", "programs", "programmes",
  "scheme", "schemes", "speaking", "speaker", "fluent", "entry", "level", "early", "career", "careers", "tech", "my", "me", "im", "am",
  // Other languages' little words ("prácticas en Madrid", "Praktikum für Studenten").
  "en", "de", "la", "el", "los", "las", "para", "un", "una", "und", "fur", "im", "bei", "le", "les", "des", "du", "pour", "et", "dans", "au", "aux", "voor", "van", "het", "een", "en",
]);

/** "Job" and "role" in the other languages ("trabajo de datos", "puesto junior"). Dropped too, unless the search says no (NEGATIONS). */
const JOB_WORDS = new Set([
  "trabajo", "trabajos", "programa", "programas", "empleo", "empleos", "puesto", "puestos", "vacante", "vacantes", "emploi", "emplois", "stelle", "stellen", "vacature", "vacatures", "baan",
]);

const REQUEST_OPENINGS = ["je suis a la recherche", "je cherche", "je recherche", "ich bin auf der suche", "ich suche", "estoy buscando", "busco", "ik ben op zoek", "ik zoek"];
const CLAUSE_CONNECTORS = new Set(["avec", "mit", "con", "met", "ein", "eine", "einen"]);
/**
 * Words that only hold a sentence together ("internship where I can write Rust",
 * "quiero trabajar en Barcelona y hablo francés"). Dropped only in a sentence that
 * also names something we know (contextualFiller), so a short search for one of
 * them still looks for it. Leave out any word that can name a kind of work ("writing", "it", "algo").
 */
const SENTENCE_WORDS = new Set([
  "speak", "speaks", "where", "can", "could", "would", "like", "want", "wants", "work", "working", "works", "write", "that", "which", "who", "is", "are", "do", "have", "has", "be",
  "there", "any", "some", "please", "find", "show", "use", "using", "on", "as", "by", "this", "you", "your", "we",
  "quiero", "quisiera", "gustaria", "trabajar", "hablo", "habla", "hable", "hablen", "hablar", "que", "y", "o", "donde", "puedo", "pueda", "es", "soy", "tengo", "como", "unas", "unos",
  "je", "parle", "parler", "travailler", "veux", "voudrais", "ou", "qui", "poste",
  "ich", "spreche", "mochte", "arbeiten", "wo", "als", "die", "der", "das", "ist", "kann",
  "ik", "spreek", "wil", "werken", "waar", "op",
]);
/**
 * "No hablo alemán", "I can't speak French": without its other words, a "no" is
 * one unknown word that the search forgives, and the jobs that need the language
 * come first. So a search that says no keeps all its words.
 */
const NEGATIONS = new Set(["no", "not", "without", "never", "cannot", "cant", "dont", "sin", "ohne", "nicht", "kein", "keine", "keinen", "pas", "sans", "geen", "niet", "zonder"]);
function saysNo(tokens: Token[], words: string[]): boolean {
  return tokens.some(({ token }) => NEGATIONS.has(token)) || words.some((word) => /n['’]t$/i.test(word));
}
const MONTH_UNITS = new Set(["month", "months", "mois", "monat", "monate", "monaten", "mes", "meses", "maand", "maanden"]);
const HALF_YEAR = new Set(["half year", "half a year", "halbjahr", "halbes jahr", "demi annee", "medio ano", "half jaar"]);
const MONTH_COUNTS = new Map<string, number>();
for (const language of [
  "one two three four five six seven eight nine ten eleven twelve",
  "un deux trois quatre cinq six sept huit neuf dix onze douze",
  "ein zwei drei vier funf sechs sieben acht neun zehn elf zwolf",
  "un dos tres cuatro cinco seis siete ocho nueve diez once doce",
  "een twee drie vier vijf zes zeven acht negen tien elf twaalf",
]) {
  language.split(" ").forEach((word, i) => MONTH_COUNTS.set(word, i + 1));
}
const DURATION_QUALIFIERS = /(?:^| )(?:at least|at most|up to|no more than|no less than|more than|less than|around|about|approximately|min(?:imum)?|max(?:imum)?|au moins|au plus|jusqu a|plus de|moins de|environ|mindestens|hochstens|bis zu|circa|etwa|al menos|como maximo|hasta|mas de|menos de|alrededor de|minstens|maximaal|ten minste|ten hoogste|tot|ongeveer)$/;
const DURATION_RANGE_LINKS = new Set(["to", "and", "or", "a", "et", "ou", "y", "o", "bis", "und", "oder", "tot", "en", "of"]);
const DURATION_BOUND_SUFFIXES = new Set(["or more", "or less", "ou plus", "ou moins", "au minimum", "au maximum", "o mas", "o menos", "oder mehr", "oder weniger", "of meer", "of minder"]);

/** "Social work" and "trabajo social" name a job, so there "work" and "trabajo" are searched for like any other word. */
function inSocialWork(tokens: Token[], i: number): boolean {
  const { token } = tokens[i];
  return (token === "work" && tokens[i - 1]?.token === "social") || (token === "trabajo" && tokens[i + 1]?.token === "social");
}

type Token = { token: string; at: number };

type Weighted = { words: string[]; weight: number; fuzzy: boolean };

const ALIAS_BY_KEY = new Map<string, Alias>();
for (const alias of ALIASES) for (const key of alias.keys) ALIAS_BY_KEY.set(wordsOf(key).join(" "), alias);
const LONGEST_KEY = Math.max(...[...ALIAS_BY_KEY.keys()].map((key) => key.split(" ").length));

/**
 * Keys never guessed from a typo, because a search for something else is just as
 * close: "AI security" to "it security", "programmatic" to "programmation",
 * "beta" to "beca", "gcc" to "gnc".
 */
const EXACT_KEYS = new Set([
  "it security", "it sicherheit", "securite informatique", "programmation", "gnc", "beca", "becas",
]);
const TYPO_KEYS = [...ALIAS_BY_KEY].filter(([key]) => !EXACT_KEYS.has(key));

/** A key within a typo of the phrase ("machin learning" → "machine learning"), for longer phrases only. */
function fuzzyAlias(phrase: string): Alias | undefined {
  if (phrase.length < 6) return undefined;
  const allowed = phrase.length >= 10 ? 2 : 1;
  for (const [key, alias] of TYPO_KEYS) {
    if (key.length >= 6 && key.split(" ").length === phrase.split(" ").length && editDistance(phrase, key) <= allowed) return alias;
  }
  return undefined;
}

/**
 * A short typed word one slip away from a short alias key ("gmt" → "gtm",
 * "aa" → "ai"). Skipped when the word is one the jobs use ("data", "java"),
 * and when two keys are equally close (then we don't guess).
 */
function shortFuzzyAlias(token: string, vocab?: ReadonlySet<string>): Alias | undefined {
  if (token.length < 2 || token.length > 5 || /\d/.test(token) || STOPWORDS.has(token) || JOB_WORDS.has(token) || vocab?.has(token)) return undefined;
  const found = new Map<Alias, number>();
  for (const [key, alias] of TYPO_KEYS) {
    if (key.includes(" ") || key.length < 2 || key.length > 5 || Math.abs(key.length - token.length) > 1) continue;
    // Two letters swapped fits any length; other slips only from 3 letters on, never changing the first letter of a short word.
    const close = isSwap(token, key) || (key[0] === token[0] && editDistance(token, key) === 1) || (token.length === 2 && key.length === 2 && editDistance(token, key) === 1);
    if (close) found.set(alias, Math.min(found.get(alias) ?? 9, isSwap(token, key) ? 0 : 1));
  }
  if (found.size === 0) return undefined;
  const best = Math.min(...found.values());
  const top = [...found].filter(([, rank]) => rank === best);
  return top.length === 1 ? top[0][0] : undefined;
}

/** A search longer than this many concepts ignores the rest: keeps the work per request small. */
const MAX_CONCEPTS = 8;

// --- Concepts: what the typed words mean ---

export type Concept = {
  /** The typed words, as typed (for the tag). */
  text: string;
  /** Positions of the typed words (split on spaces), for the tag's "remove" link. */
  at: number[];
  /** Ways this concept may be written, with how much each counts. */
  alts: Weighted[];
  meta: Meta;
  /** A city this word names (canonical slug), when it matches a city we list. */
  city?: string;
  /** Several cities typed side by side ("berlin madrid"): any of them matches. */
  cities?: string[];
  /** A level, place, way of working, visa or language: a missing one only demotes a job, never hides it. */
  modifier: boolean;
  /** Other writings shown in the tag's tooltip ("also matches growth, sales"). */
  also: string[];
};

export type Query = { words: string[]; concepts: Concept[] };

/** All city slugs that can be named, from the jobs: used to recognise "berlin" as a place. */
function cityWordSet(cities: string[]): Map<string, string> {
  const byWord = new Map<string, string>(); // folded city name (words joined by space) → canonical slug
  for (const name of cities) {
    const slug = citySlug(name);
    if (slug) byWord.set(wordsOf(name).join(" "), slug);
  }
  for (const [alias, canonical] of Object.entries(CITY_ALIASES)) byWord.set(alias.split("-").join(" "), canonical);
  return byWord;
}

function aliasesOfCity(canonical: string): string[] {
  const names = new Set<string>([canonical.split("-").join(" ")]);
  for (const [alias, target] of Object.entries(CITY_ALIASES)) if (target === canonical) names.add(alias.split("-").join(" "));
  return [...names];
}

function contextualFiller(tokens: Token[], words: string[], cityNames: Map<string, string>): Set<number> {
  if (tokens.length < 4) return new Set();
  const typed = tokens.map(({ token }) => token);
  const no = saysNo(tokens, words);
  const phrase = `${typed.join(" ")} `;
  const opening = REQUEST_OPENINGS.find((start) => phrase.startsWith(`${start} `));
  const openingLength = opening?.split(" ").length ?? 0;
  const protectedTokens = new Set<number>();
  for (let i = 0; i < typed.length; i++) {
    for (let length = 1; length <= Math.max(LONGEST_KEY, 3) && i + length <= typed.length; length++) {
      const phrase = typed.slice(i, i + length).join(" ");
      if (ALIAS_BY_KEY.has(phrase) || cityNames.has(phrase)) {
        for (let at = i; at < i + length; at++) protectedTokens.add(at);
      }
    }
  }
  // Require a recognized search term so a prose fragment or literal short query keeps its words.
  if (protectedTokens.size === 0) return new Set();
  const filler = new Set<number>();
  typed.forEach((token, i) => {
    // Capitalized acronyms such as MIT can be meaningful even beside a known role.
    const word = words[tokens[i].at];
    const contraction = /['’](?:d|ll|ve|m|re)$/i.test(word) && word.toLowerCase().endsWith(token);
    const connector = (contraction && !no) || ((CLAUSE_CONNECTORS.has(token) || (SENTENCE_WORDS.has(token) && !no)) && !/^[A-Z]{2,}$/.test(word));
    if (!protectedTokens.has(i) && !inSocialWork(tokens, i) && (i < openingLength || connector)) filler.add(i);
  });
  return filler;
}

function monthCount(word: string | undefined): number | undefined {
  if (word === undefined) return undefined;
  return /^\d+$/.test(word) ? Number(word) : MONTH_COUNTS.get(word);
}

function durationAt(tokens: Token[], i: number, words: string[]): Concept | undefined {
  const count = monthCount(tokens[i].token);
  const unit = tokens[i + 1]?.token;
  const suffix = tokens.slice(i, i + 3).map(({ token }) => token);
  const halfYearLength = [3, 2, 1].find((length) => suffix.length >= length && HALF_YEAR.has(suffix.slice(0, length).join(" ")));
  const durationMonths = halfYearLength ? 6 : MONTH_UNITS.has(unit ?? "") ? count : undefined;
  if (durationMonths === undefined || durationMonths < 1 || durationMonths > 60) return undefined;

  const length = halfYearLength ?? 2;
  const before = tokens.slice(Math.max(0, i - 3), i).map(({ token }) => token).join(" ");
  const previous = tokens[i - 1]?.token ?? "";
  const previousIsLink = DURATION_RANGE_LINKS.has(previous);
  const previousQuantity = i - (previousIsLink ? 2 : 1);
  const previousLength = MONTH_UNITS.has(tokens[previousQuantity]?.token ?? "") ? previousQuantity - 1 : previousQuantity;
  const next = tokens[i + length]?.token;
  const after = tokens.slice(i + length, i + length + 2).map(({ token }) => token).join(" ");
  if (DURATION_QUALIFIERS.test(before) || (next && DURATION_QUALIFIERS.test(next))) return undefined;
  if (DURATION_BOUND_SUFFIXES.has(after) || monthCount(next) !== undefined) return undefined;
  if (monthCount(tokens[previousLength]?.token) !== undefined) return undefined;
  if (next && DURATION_RANGE_LINKS.has(next) && monthCount(tokens[i + length + 1]?.token) !== undefined) return undefined;
  if (/^[<>≤≥~+−-]/.test(words[tokens[i].at]) || /^(?:[<>]=?|[≤≥~])$/.test(words[tokens[i].at - 1] ?? "")) return undefined;

  const span = tokens.slice(i, i + length);
  // Keep the entire unit and quantity in the same tag, including typed hyphens.
  const at = [...new Set(span.map((token) => token.at))];
  return {
    text: at.map((index) => words[index]).join(" "),
    at,
    alts: [{ words: span.map(({ token }) => token), weight: 1, fuzzy: false }],
    meta: { durationMonths },
    modifier: true,
    also: [],
  };
}

export function parseQuery(query: string, cities: string[] = [], vocab?: ReadonlySet<string>): Query {
  const words = query.trim().split(/\s+/).filter(Boolean);
  // Every typed word, folded; a word like "go-to-market" gives several tokens that share a position.
  const tokens: Token[] = words.flatMap((word, at) => wordsOf(word).map((token) => ({ token, at })));
  const cityNames = cityWordSet(cities);
  const filler = contextualFiller(tokens, words, cityNames);
  const no = saysNo(tokens, words);
  const cityBreaks = new Set<number>();
  const concepts: Concept[] = [];

  for (let i = 0; i < tokens.length && concepts.length < MAX_CONCEPTS; ) {
    const duration = durationAt(tokens, i, words);
    if (duration) {
      concepts.push(duration);
      i += duration.alts[0].words.length;
      continue;
    }
    if (filler.has(i)) {
      cityBreaks.add(tokens[i].at);
      i++;
      continue;
    }
    let taken = 0;
    for (let length = Math.min(LONGEST_KEY, tokens.length - i); length >= 1 && taken === 0; length--) {
      const span = tokens.slice(i, i + length);
      if (span.some((_, offset) => filler.has(i + offset))) continue;
      const phrase = span.map((t) => t.token).join(" ");
      const alias = ALIAS_BY_KEY.get(phrase) ?? fuzzyAlias(phrase) ?? (length === 1 && !cityNames.has(phrase) ? shortFuzzyAlias(phrase, vocab) : undefined);
      if (alias && !(length === 1 && (STOPWORDS.has(phrase) || JOB_WORDS.has(phrase)))) {
        const alts: Weighted[] = [{ words: phrase.split(" "), weight: 1, fuzzy: true }];
        for (const key of alias.keys) {
          const keyWords = wordsOf(key);
          if (keyWords.join(" ") !== phrase) alts.push({ words: keyWords, weight: 0.9, fuzzy: false });
        }
        for (const [list, weight] of [[alias.alts, 0.8], [alias.related ?? [], 0.5]] as const) {
          for (const alt of list) {
            const altWords = wordsOf(alt);
            if (altWords.join(" ") !== phrase) alts.push({ words: altWords, weight, fuzzy: false });
          }
        }
        const meta = alias.meta ?? {};
        concepts.push({
          text: span.map((t) => words[t.at]).filter((w, k, all) => all.indexOf(w) === k).join(" "),
          at: [...new Set(span.map((t) => t.at))],
          alts: dedupe(alts),
          meta,
          modifier: Boolean(meta.level || meta.mode || meta.visa || meta.lang || meta.country),
          also: alias.alts.filter((alt) => wordsOf(alt).join(" ") !== phrase).slice(0, 6),
        });
        taken = length;
      }
    }
    if (taken > 0) {
      i += taken;
      continue;
    }
    const { token, at } = tokens[i];
    i++;
    if (STOPWORDS.has(token) || (JOB_WORDS.has(token) && !no && !inSocialWork(tokens, i - 1))) continue;
    // A city, possibly in another language ("münchen") or two words ("frankfurt am main", handled by its first word).
    let city = cityNames.get(token);
    let span = [token];
    for (let length = 3; length >= 2 && !city; length--) {
      const phrase = [token, ...tokens.slice(i, i + length - 1).map((t) => t.token)].join(" ");
      if (cityNames.has(phrase) && tokens.slice(i, i + length - 1).length === length - 1) {
        city = cityNames.get(phrase);
        span = phrase.split(" ");
        i += length - 1;
      }
    }
    const alts: Weighted[] = [{ words: span, weight: 1, fuzzy: true }];
    if (city) for (const name of aliasesOfCity(city)) if (name !== span.join(" ")) alts.push({ words: name.split(" "), weight: 0.9, fuzzy: false });
    const lastAt = span.length > 1 ? tokens[i - 1].at : at;
    const positions = [...new Set([at, lastAt])];
    concepts.push({
      text: positions.map((p) => words[p]).filter((w, k, all) => all.indexOf(w) === k).join(" "),
      at: positions,
      alts: dedupe(alts),
      meta: {},
      city,
      modifier: Boolean(city),
      also: city ? aliasesOfCity(city).filter((name) => name !== span.join(" ")).slice(0, 4) : [],
    });
  }
  return { words, concepts: mergeCities(concepts, cityBreaks) };
}

/** "berlin madrid" (cities side by side) is one concept: a job in either place matches. */
function mergeCities(concepts: Concept[], cityBreaks: ReadonlySet<number>): Concept[] {
  const merged: Concept[] = [];
  for (const concept of concepts) {
    const last = merged[merged.length - 1];
    if (concept.city && last?.city && ![...cityBreaks].some((at) => at > last.at.at(-1)! && at < concept.at[0])) {
      merged[merged.length - 1] = {
        ...last,
        text: `${last.text} ${concept.text}`,
        at: [...new Set([...last.at, ...concept.at])],
        alts: dedupe([...last.alts, ...concept.alts]),
        cities: [...(last.cities ?? [last.city]), concept.city],
        also: [...last.also, ...concept.also].slice(0, 6),
      };
    } else merged.push(concept);
  }
  return merged;
}

function dedupe(alts: Weighted[]): Weighted[] {
  const seen = new Map<string, Weighted>();
  for (const alt of alts) {
    const key = alt.words.join(" ");
    const kept = seen.get(key);
    if (!kept || alt.weight > kept.weight) seen.set(key, alt);
  }
  return [...seen.values()];
}

/** The search text with one concept's words taken out (for the tag's "remove" link). */
export function queryWithout(query: Query, concept: Concept): string {
  const gone = new Set(concept.at);
  return query.words.filter((_, at) => !gone.has(at)).join(" ");
}

/** Single-word alias keys ("gtm", "swe", "marketing"): what a misspelt word may have been. */
export const ALIAS_WORDS: string[] = [...ALIAS_BY_KEY.keys()].filter((key) => !key.includes(" ") && !EXACT_KEYS.has(key));

// --- Matching a word to a field's words ---

/** Edit distance with swaps of neighbours counted as one change ("teh" → "the"). */
export function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** Two words that differ only by two neighbouring letters swapped ("gmt" / "gtm"). */
export function isSwap(a: string, b: string): boolean {
  if (a.length !== b.length || a === b) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

/**
 * A slip a typist makes in a short word: two letters swapped, or (4+ letters)
 * one letter wrong, missing or extra with the first letter right. Short words
 * are matched this loosely only when they are not themselves a word we know.
 */
export function shortTypo(typed: string, found: string): boolean {
  if (typed.length < 3 || typed.length > 4 || found.length < 3) return false;
  if (isSwap(typed, found)) return true;
  return typed.length === 4 && typed[0] === found[0] && editDistance(typed, found) === 1;
}

/** How well a typed word matches a word in the job: 1 exact … 0 not at all. */
export function wordQuality(typed: string, found: string, fuzzy: boolean): number {
  if (typed === found) return 1;
  // "market" → "marketing", but not "data" → "databricks": the rest must be a short ending.
  if (typed.length >= 3 && found.startsWith(typed) && found.length - typed.length <= 4) return 0.85;
  if (found.length >= 4 && typed.startsWith(found) && typed.length - found.length <= 4) return 0.8; // "engineering" → "engineer"
  // Compounds: "praktikum" at the end of "pflichtpraktikum", "software" at the start of "softwareentwickler".
  if (typed.length >= 7 && (found.endsWith(typed) || found.startsWith(typed))) return 0.7;
  if (fuzzy && typed.length >= 5 && found.length >= 4) {
    const allowed = typed.length >= 9 ? 2 : 1;
    if (editDistance(typed, found) <= allowed) return 0.6;
  }
  if (fuzzy && shortTypo(typed, found)) return 0.55;
  return 0;
}

/** Best match of a phrase (list of words) inside a field's words; words side by side count fully. */
function phraseQuality(alt: Weighted, field: string[]): number {
  if (field.length === 0) return 0;
  const [first, ...rest] = alt.words;
  let best = 0;
  for (let i = 0; i < field.length; i++) {
    const head = wordQuality(first, field[i], alt.fuzzy);
    if (head === 0) continue;
    if (rest.length === 0) {
      best = Math.max(best, head);
      continue;
    }
    let total = head;
    let adjacent = true;
    for (let k = 0; k < rest.length; k++) {
      const next = wordQuality(rest[k], field[i + 1 + k] ?? "", alt.fuzzy);
      if (next === 0) {
        adjacent = false;
        break;
      }
      total += next;
    }
    if (adjacent) best = Math.max(best, total / alt.words.length);
  }
  if (best === 0 && rest.length > 0) {
    // Same words, not side by side: counts less.
    const each = alt.words.map((word) => Math.max(0, ...field.map((found) => wordQuality(word, found, alt.fuzzy))));
    if (each.every((q) => q > 0)) best = (each.reduce((a, b) => a + b, 0) / each.length) * 0.6;
  }
  return best;
}

// --- The job's fields ---

const WEIGHT = { title: 10, company: 8, city: 8, location: 5, stack: 5, level: 6, family: 4, country: 6, mode: 5, visa: 5, lang: 3, description: 3 } as const;

export type JobIndex = {
  job: PublicJob;
  title: string[];
  company: string[];
  city: string[];
  location: string[];
  stack: string[];
  citySlugs: string[];
};

export function indexJob(job: PublicJob): JobIndex {
  const cityWords = job.cities.flatMap((city) => [...wordsOf(city), ...(CITY_ALIASES[citySlug(city)] ? wordsOf(CITY_ALIASES[citySlug(city)].replace(/-/g, " ")) : [])]);
  return {
    job,
    title: wordsOf(job.title),
    company: wordsOf(job.company_name),
    city: cityWords,
    location: wordsOf(job.location ?? ""),
    stack: job.stack.flatMap(wordsOf),
    citySlugs: job.cities.map(citySlug),
  };
}

/** How well one concept fits one job (0: not at all), and the best field it matched in. */
export function conceptScore(concept: Concept, index: JobIndex, descScore = 0): number {
  const { job } = index;
  if (concept.meta.durationMonths !== undefined) return job.duration_months === concept.meta.durationMonths ? WEIGHT.level : 0;
  const hits: number[] = [];
  const fields: [keyof typeof WEIGHT, string[]][] = [
    ["title", index.title], ["company", index.company], ["city", index.city], ["location", index.location], ["stack", index.stack],
  ];
  for (const alt of concept.alts) {
    for (const [name, words] of fields) {
      const quality = phraseQuality(alt, words);
      if (quality > 0) hits.push(WEIGHT[name] * quality * alt.weight);
    }
  }
  const { meta } = concept;
  if (meta.family && job.role_family === meta.family) hits.push(WEIGHT.family);
  if (meta.level && job.level === meta.level) hits.push(WEIGHT.title);
  if (meta.country && job.countries.includes(meta.country)) hits.push(WEIGHT.country);
  if (meta.mode && job.work_mode === meta.mode) hits.push(WEIGHT.mode);
  if (meta.visa && job.visa_sponsorship === "yes") hits.push(WEIGHT.visa);
  if (meta.lang && job.languages_required.includes(meta.lang)) hits.push(WEIGHT.lang);
  if (concept.city && (concept.cities ?? [concept.city]).some((city) => index.citySlugs.includes(city))) hits.push(WEIGHT.city);
  // Description: only for plain words ("python"), never for a place or level (a London job may name Berlin as its sister office). Weaker than any title hit.
  if (descScore > 0 && !concept.modifier) hits.push(WEIGHT.description * Math.min(1, 0.4 + descScore * 2));
  if (hits.length === 0) return 0;
  hits.sort((a, b) => b - a);
  // The best match counts in full; other fields that also match add a little.
  return hits[0] + 0.25 * hits.slice(1).reduce((a, b) => a + b, 0);
}

export type Ranked = { job: PublicJob; score: number };

/** Typed words side by side in the title ("ai content" in "AI Content Intern") earn a bonus. */
function phraseBonus(query: Query, index: JobIndex): number {
  const typed = query.concepts.map((concept) => concept.alts[0].words);
  if (typed.length < 2) return 0;
  const side = (pair: string[]) => index.title.some((_, k) => pair.every((word, n) => wordQuality(word, index.title[k + n] ?? "", false) >= 0.85));
  let pairs = 0;
  for (let i = 0; i + 1 < typed.length; i++) if (side([...typed[i], ...typed[i + 1]])) pairs++;
  return pairs * 5 + (pairs === typed.length - 1 ? 5 : 0);
}

export type SearchRanking = {
  /** Jobs matching every concept, best first. */
  full: Ranked[];
  /** Jobs missing exactly one modifier concept, best first: shown after `full`. */
  partial: Ranked[];
  /** How many jobs each concept matched alone (0 → the tag says nothing matches it). */
  matchedBy: number[];
};

/** For each job id, how well each concept fits its description (0..1), from the database function. */
export type DescriptionScores = ReadonlyMap<number, number[]>;

export function rankJobs(jobs: PublicJob[], query: Query, descriptions?: DescriptionScores): SearchRanking {
  const { concepts } = query;
  const full: Ranked[] = [];
  const partial: Ranked[] = [];
  const matchedBy = concepts.map(() => 0);
  for (const job of jobs) {
    const index = indexJob(job);
    const fromText = descriptions?.get(job.id);
    const scores = concepts.map((concept, at) => conceptScore(concept, index, fromText?.[at] ?? 0));
    scores.forEach((score, i) => {
      if (score > 0) matchedBy[i]++;
    });
    const missing = scores.flatMap((score, i) => (score === 0 ? [i] : []));
    const total = scores.reduce((a, b) => a + b, 0) + phraseBonus(query, index);
    if (missing.length === 0) full.push({ job, score: total });
    // One missing word is forgiven when it is a place/level-type word, or when the search has 3+ words (a chatty or misspelt word must not empty the list).
    else if (missing.length === 1 && concepts.length >= 2 && (concepts[missing[0]].modifier || concepts.length >= 3)) partial.push({ job, score: total });
  }
  const byScore = (a: Ranked, b: Ranked) => b.score - a.score || a.job.id - b.job.id;
  return { full: full.sort(byScore), partial: partial.sort(byScore), matchedBy };
}


/**
 * For a search with no full or partial match: jobs that fit at least one of the
 * words, the ones fitting most words (then best score) first. Shown under "Closest
 * matches", never counted as results.
 */
export function closestJobs(jobs: PublicJob[], query: Query, descriptions?: DescriptionScores, limit = 10): Ranked[] {
  const found: (Ranked & { fits: number })[] = [];
  for (const job of jobs) {
    const index = indexJob(job);
    const fromText = descriptions?.get(job.id);
    const scores = query.concepts.map((concept, at) => conceptScore(concept, index, fromText?.[at] ?? 0));
    const fits = scores.filter((score) => score > 0).length;
    if (fits > 0) found.push({ job, fits, score: scores.reduce((a, b) => a + b, 0) });
  }
  found.sort((a, b) => b.fits - a.fits || b.score - a.score || a.job.id - b.job.id);
  return found.slice(0, limit);
}
