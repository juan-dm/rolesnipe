/**
 * Checks two of a model's answers against the listing's own words (roadmap,
 * A3): a required language stays only if the listing names it, and a visa
 * answer only if the listing talks about visas or the right to work. Anything
 * else becomes "not stated". It only removes answers, never adds or changes one.
 *
 * What it can't see: a language that is named but not required ("our French
 * customers", "Spanish is a plus"), or a visa "yes" that should be "no".
 *
 * Built on the 50 dev listings, then frozen before dev2 was read: a test fails
 * if this file changes. A change needs a new version, chosen on dev only.
 */
import type { Fields } from "./prompts/v1/schema";

/** Listings come in these languages, so a language's name is looked for in each: "German", "Deutsch", "allemand" … */
const WRITTEN_IN = ["en", "de", "fr", "es", "nl"].map((locale) => new Intl.DisplayNames([locale], { type: "language", fallback: "none" }));
const OTHER_NAMES: Record<string, string[]> = {
  en: ["anglophone"],
  de: ["germanophone"],
  fr: ["francophone"],
  es: ["castellano", "castilian", "hispanophone", "hispanohablante"],
  nl: ["flemish", "vlaams", "holandes", "hollandais", "hollandisch", "neerlandophone"],
  zh: ["mandarin"],
};

/** Lower case, without accents and with plain apostrophes, so "Español" and "espanol" are one word. */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").replaceAll("’", "'").toLowerCase();

/** "German" is also the start of "Germany", "Deutsch" of "Deutschland" and "aleman" of "Alemania". */
const NOT_A_COUNTRY = "(?!y\\b|land|ia\\b)";

/** "CV in English": the language of the application, not one the job asks for. */
const APPLICATION_IN =
  /\b(?:cvs?|resumes?|curriculum vitae|cover letters?|motivation letters?|applications?|lebenslauf|anschreiben|bewerbung|bewerbungsunterlagen|lettre de motivation|candidature|carta de presentacion|candidatura|motivatiebrief|sollicitatie)\b[^.!?,;\n]{0,15}\b(?:in|en|auf|op|het)\s+(?:\p{L}+\s+(?:or|and|oder|und|ou|et|o|y|of)\s+)?$/u;

/** Whether the listing names the language somewhere other than in "send your CV in …". */
export function namesLanguage(text: string, code: string): boolean {
  let names: string[];
  try {
    names = WRITTEN_IN.flatMap((language) => language.of(code) ?? []);
  } catch {
    return false; // not a language code
  }
  const listing = fold(text);
  const words = [...new Set([...names, ...(OTHER_NAMES[code] ?? [])].map(fold))];
  if (words.length === 0) return false; // no such language, so nothing in the text can support it
  // Only the start has to match: "Englischkenntnisse", "anglaise", "Nederlandse".
  const mentions = listing.matchAll(new RegExp(`(?<!\\p{L})(?:business-?)?(?:${words.join("|")})${NOT_A_COUNTRY}`, "gu"));
  return [...mentions].some((mention) => !APPLICATION_IN.test(listing.slice(Math.max(0, mention.index - 80), mention.index)));
}

/** Words for visas, permits and the right to work. "Sponsors a student team" is not one of them. */
const WORK_RIGHTS = new RegExp(
  [
    "\\bvisas?\\b", "visum", "\\bvisa(?:unter|sponsor|antrag)", "\\bvisados?\\b", "\\bsponsorship\\b",
    "\\b(?:unable|not able|able) to sponsor\\b", "\\b(?:cannot|can'?t|can|do not|don'?t|won'?t|will not|will|not) sponsor\\b", "\\bsponsor (?:you|your|candidates|applicants|employees|international)\\b",
    "\\bwork(?:ing)? permits?\\b", "\\bresiden(?:ce|cy|t) permits?\\b", "\\bpermission to work\\b", "\\bright to (?:live and )?work\\b", "\\b(?:eligible|eligibility|authori[sz]ed|authori[sz]ation|entitled) to (?:live and )?work\\b",
    "\\bwork authori[sz]ation\\b", "\\barbeitserlaubnis", "\\barbeitsgenehmigung", "\\baufenthalts(?:titel|erlaubnis|genehmigung)",
    "\\bpermis de travail\\b", "\\btitre de sejour\\b", "\\bautorisation de travail", "\\bautorise(?:e|s|es)? a travailler\\b", "\\bdroit de travailler\\b",
    "\\bpermiso de (?:trabajo|residencia)\\b", "\\bautorizacion (?:de|para) trabaj", "\\bderecho a trabajar\\b",
    "\\bwerkvergunning", "\\bverblijfsvergunning", "\\btewerkstellingsvergunning",
  ].join("|"),
  "u",
);

export const mentionsWorkRights = (text: string): boolean => WORK_RIGHTS.test(fold(text));

/** The two fields the check looks at, as a model answered them. */
type Checked = Pick<Fields, "languages_required"> & { visa_sponsorship: string | null };

/** The same answer without the languages and the visa answer that the listing's words don't support. */
export function keepSupported<T extends Checked>(answer: T, text: string): T {
  return {
    ...answer,
    languages_required: answer.languages_required.filter((code) => namesLanguage(text, code)),
    visa_sponsorship: answer.visa_sponsorship !== null && mentionsWorkRights(text) ? answer.visa_sponsorship : answer.visa_sponsorship && "not_stated",
  };
}
