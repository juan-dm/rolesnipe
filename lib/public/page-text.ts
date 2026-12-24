/**
 * The title and description search engines and shared links show for a role,
 * role × city or company page. Both come from the roles open right now: which
 * levels there are, where, and at which companies. No counts in them, because a
 * search result can be days old.
 */
import { citiesOf, ROLES, type Level, type PublicJob, type Role } from "./jobs";

export type PageText = { title: string; description: string };

/** Search results cut a description at about this many characters. */
const MAX_LENGTH = 155;
const ENDING = "Check whether you can apply.";

/** "A", "A and B", "A, B and C", or "A, B, C and more" when there are more than `max`. */
function listed(names: string[], max = 3): string {
  const shown = names.slice(0, max);
  if (names.length > max) return `${shown.join(", ")} and more`;
  return shown.length < 2 ? shown.join("") : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
}

/** The levels open on this page: "internships, graduate and junior roles", or only "internships". */
export function levelsText(jobs: PublicJob[]): string {
  const has = (level: Level) => jobs.some((job) => job.level === level);
  const roles = [has("graduate") && "graduate", has("junior") && "junior"].filter((level) => level !== false);
  if (!has("intern")) return roles.length > 0 ? `${roles.join(" and ")} roles` : "early-career roles";
  if (roles.length === 0) return "internships";
  return roles.length === 2 ? "internships, graduate and junior roles" : `internships and ${roles[0]} roles`;
}

/** Each different value once, the most frequent first, then A to Z. */
function mostCommon(values: string[]): string[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en")).map(([value]) => value);
}

/** The longest version that fits, naming three things, then two, then one, then none. */
function fitting(sentence: (max: number) => string): string {
  for (const max of [3, 2, 1]) {
    const text = `${sentence(max)} ${ENDING}`;
    if (text.length <= MAX_LENGTH) return text;
  }
  return `${sentence(0)} ${ENDING}`;
}

const after = (word: string, names: string[], max: number) => (names.length > 0 && max > 0 ? ` ${word} ${listed(names, max)}` : "");

/** /jobs/<role> and, with a city, /jobs/<role>/<city>. `jobs` are the page's shown jobs. */
export function rolePageText(role: Role, jobs: PublicJob[], cityName?: string): PageText {
  const title = `${role.label} ${levelsText(jobs)}${cityName ? ` in ${cityName}` : ""}`;
  const companies = mostCommon(jobs.map((job) => job.company_name));
  const cities = citiesOf(jobs).map((city) => city.name);
  return {
    title,
    description: fitting((max) => `${title}${cityName ? "" : after("in", cities, max)}${after("at", companies, max)}.`),
  };
}

/** /companies/<slug>. `jobs` are the company's shown jobs, which can be none. */
export function companyPageText(name: string, jobs: PublicJob[]): PageText {
  const title = `${name}: ${levelsText(jobs)}`;
  if (jobs.length === 0) {
    return { title, description: `${name} has no open internships, graduate or junior roles right now. See which other companies do.` };
  }
  const labels = mostCommon(jobs.map((job) => job.role_family)).flatMap((family) => {
    const role = ROLES.find((candidate) => candidate.family === family);
    if (!role) return [];
    return [/^AI\b/.test(role.label) ? role.label : role.label[0].toLowerCase() + role.label.slice(1)];
  });
  const cities = citiesOf(jobs).map((city) => city.name);
  // After a colon and split by commas, because some labels hold an "and" of their own.
  const kinds = (max: number) => {
    if (labels.length === 0 || max === 0) return "";
    return `: ${labels.slice(0, max).join(", ")}${labels.length > max ? " and more" : ""}`;
  };
  return { title, description: fitting((max) => `Open ${levelsText(jobs)} at ${name}${after("in", cities, max)}${kinds(max)}.`) };
}
