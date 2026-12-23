import { CITY_ALIASES } from "../public/cities";
import { EUROPE_MAP } from "../public/europe-map";
import type { Level, RoleFamily, WorkMode } from "../public/jobs";

export type Source = {
  title: string; location: string | null; employment_type: string | null;
  seniority?: string | null; description?: string | null;
};

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[_–—-]+/g, " ");

export function listingLevel(job: Source): Level {
  const title = fold(job.title);
  if (/\b(open application|talent pool|future opportunities|ausbildung|initiativbewerbung)\b/.test(title)) return "other";
  // Open to several levels: the most junior one counts (evals/labelling-guide.md, "Level").
  if (/\b(junior|jr) ?(\/|or|oder|ou|o|of) ?(mid|senior|sr)\b/.test(title)) return "junior";
  // A senior word usually settles it, unless the board itself files the job as an
  // internship: "Business Development Intern to the Senior Growth Leadership".
  const filedAsIntern = /\b(interns?|internship|working student)\b/.test(fold(job.employment_type ?? ""));
  if (!filedAsIntern && /\b(senior|sr|principal|head of|director|lead engineer|staff engineer)\b/.test(title)) return "other";
  const evidence = [title, fold(job.employment_type ?? ""), fold(job.seniority ?? "")];
  for (const text of evidence) {
    if (/\b(graduated internship|practicas para titulados)\b/.test(text)) return "graduate";
    if (/\b(interns?|internships?|working students?|student placement|industrial placement|stagiair[e]?s?|alternance|alternante?|practicas|becari[oa]s?|beca|afstudeerstage|meewerkstage)\b|praktikum|praktikant|werkstudent/.test(text)
        || (/\bstage\b/.test(text) && !/\b(early|late|growth|seed|next|first|second) stage\b/.test(text))) return "intern";
    if (/\b(new grads?|graduate[s]?|trainees?|jeune diplome|recien graduado|berufseinsteiger)\b/.test(text)) return "graduate";
    if (/\b(junior|jr|entry level)\b/.test(text)) return "junior";
  }
  // An associate title alone is ambiguous. Require explicit junior experience.
  if (/\b(associate|development representative|sdr|bdr)\b/.test(title)) {
    const body = fold(job.description ?? "");
    if (/\b(?:[3-9]|\d{2})\+? years? (?:of )?experience\b/.test(body)) return "other";
    if (/\b(?:recent graduates?|new grads?|graduate program(?:me)?)\b/.test(body)) return "graduate";
    if (/\b(?:entry level|no (?:prior )?experience (?:is )?(?:necessary|required)|[01] +(?:to +)?[12] years? (?:of )?(?:work |professional |relevant )?experience)\b/.test(body)) return "junior";
  }
  return "other";
}

const families: [RoleFamily, RegExp][] = [
  ["fde_solutions", /\b(forward deployed|ai deployment|value engineer|solutions? (engineer|consultant|architect)|sales engineer|technical consultant|customer engineer)/],
  ["growth_gtm", /\b(campaign management|crm|sales|marketing|growth|account (executive|manager|management)|business development|partnerships|customer success|sdr|bdr|gtm|seo|vertrieb|ventas|commercial|social media|brand|revenue operations)\b/],
  ["product", /\b(product (monetization|manager|management|design|operations|owner)|ux|ui|produit|produktmanagement)\b|product designer/],
  ["ai", /\b(machine learning|artificial intelligence|ai|ki|ia|ml|nlp|deep learning|computer vision|llm|mlops)\b/],
  ["data", /\b(data|analytics|business intelligence|bi|datos|donnees|datenanalyse)\b/],
  ["swe", /\b(software|frontend|backend|front end|back end|full stack|fullstack|devops|sre|swe|infrastructure|cybersecurity|security engineer|ios|android|embedded|qa|developer|entwickler|developpeur|desarrollador|platform engineer|site reliability)\b|softwareentwick/],
];

const cities = new Map<string, string>(Object.entries(EUROPE_MAP.cities).map(([slug, city]) => [slug, city.name]));
for (const name of ["Bordeaux", "Lille", "Nantes", "Grenoble", "Rennes", "Strasbourg", "Montpellier", "Leipzig", "Dresden", "Karlsruhe", "Nuremberg", "Delft", "Groningen", "Oxford", "Cardiff", "Belfast", "Zaragoza"]) {
  cities.set(fold(name), name);
}
const places = [...cities.keys(), ...Object.keys(CITY_ALIASES)].map(slug => ({
  pattern: new RegExp("\\b" + fold(slug) + "\\b"),
  name: cities.get(CITY_ALIASES[slug] ?? slug),
}));

const languages = { en: "english|anglais|englisch|ingles|engels", de: "german|deutsch|allemand|aleman|duits",
  fr: "french|francais|franzosisch|frances|frans", es: "spanish|espanol|spanisch|espagnol|spaans", nl: "dutch|nederlands|neerlandais" };

function requirements(text: string) {
  const clauses = text.split(/[.!?;\n]/).filter(s =>
    !/\b(not|no|optional|preferred|bonus|plus|nice to have|or|advantage|ideally|nicht|kein|souhaite|valorable)\b/.test(s));
  return Object.entries(languages).filter(([, names]) => {
    const lang = "(?:" + names + ")";
    const explicit = new RegExp("\\b(?:fluent in |fluency in |fluent |native |proficient in |maitrise de l['’]|fließend |fliessend )" + lang + "\\b|\\b" + lang + " (?:is required|required|speaking|fluency|c[12]|b2|obligatoire|imprescindible)\\b");
    const skill = new RegExp("\\b(?:excellent|strong|fluent|native|business fluent|professional|very good|proficien(?:t|cy) in|command of|comfortable in|speak|speaking|written and spoken|spoken and written) (?:both )?(?:(?:english|german|french|spanish|dutch) and )?" + lang + "\\b|\\b" + lang + " (?:language skills|skills|is mandatory|is a must|is essential|at (?:least )?[bc][12]|fluent|fluently)\\b");
    return clauses.some(s => explicit.test(s) || skill.test(s));
  }).map(([code]) => code);
}

function deadline(text: string) {
  const match = /(?:application deadline|apply by|closing date|date limite de candidature|bewerbungsfrist|fecha limite|sluitingsdatum)\s*:?\s*(\d{4}|\d{2})[./ ](\d{2})[./ ](\d{4}|\d{2})\b/.exec(text);
  if (!match) return null;
  const parts = match.slice(1);
  if (parts[0].length === 2) parts.reverse();
  if (parts[0].length !== 4 || parts[2].length !== 2) return null;
  const iso = parts.join("-");
  return Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().startsWith(iso) ? iso : null;
}

export function localFields(job: Source) {
  const title = fold(job.title);
  const location = fold(job.location ?? "");
  const description = fold(job.description ?? "");
  const mode = title + " " + location;
  const months = /\b([1-9]|[1-5]\d|60) (?:months?|mois|monate?|meses|maanden)\b/.exec(title);
  const visa = /\b(?:we (?:cannot|do not) (?:offer|provide) visa sponsorship|visa sponsorship is not available|no visa sponsorship)\b/.test(description)
    ? "no" : /\b(?:we (?:offer|provide) visa sponsorship|visa sponsorship is available)\b/.test(description) ? "yes" : "not_stated";
  const work_mode: WorkMode = /\bhybrid[e]?|hibrid[oa]/.test(mode) ? "hybrid"
    : /\b(on site|onsite|presencial)\b/.test(mode) ? "onsite"
    : /\bremote\b/.test(mode) && !/\b(no|not|non) remote\b/.test(mode) ? "remote" : "not_stated";
  return {
    level: listingLevel(job),
    role_family: families.find(([, pattern]) => pattern.test(title))?.[0] ?? "other",
    cities: [...new Set(places.flatMap(({ name, pattern }) => name && pattern.test(location) ? [name] : []))],
    work_mode, languages_required: requirements(title + "\n" + description),
    deadline: deadline(description), duration_months: months ? Number(months[1]) : null,
    visa_sponsorship: visa,
    student_agreement: /\b(?:convention de stage obligatoire|pflichtpraktikum erforderlich|convenio de practicas obligatorio)\b/.test(description) ? "required" : "not_stated",
  };
}
