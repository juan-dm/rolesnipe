/**
 * "Can I apply?": compares a signed-in user's profile with one job and says,
 * criterion by criterion, yes (✓), no (✗) or unclear (?). A guide, not a
 * promise: the job's side was read from the posting by an AI. No database and
 * no React, so it is tested on its own (tests/public/eligibility.test.ts).
 */
import type { Profile } from "../account/profile";
import { LANGUAGE_NAMES, type PublicJob } from "./jobs";

export type Mark = "yes" | "no" | "unknown";

export type Criterion = {
  key: "grad_year" | "languages" | "country" | "visa";
  label: string;
  mark: Mark;
  /** A full sentence for the checklist. */
  text: string;
  /** Why it is a no, as a short phrase that follows "You can't apply: ". */
  reason?: string;
};

export type Verdict = {
  overall: Mark;
  criteria: Criterion[];
  /** Spoken/visible summary: "You can apply", "You can't apply: …", "Unclear". */
  summary: string;
};

/** The job fields the check reads: lets the homepage widget ship a slim copy of each job. */
export type EligibilityJob = Pick<PublicJob, "grad_year_min" | "grad_year_max" | "languages_required" | "countries" | "visa_sponsorship">;

const COUNTRY_NAMES: Record<string, string> = { GB: "the UK", ES: "Spain", DE: "Germany", FR: "France", NL: "the Netherlands" };

/** "2026–2027", "2027", "2026 or later", "2027 or earlier". */
export function formatWindow(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return min === max ? `${min}` : `${min}–${max}`;
  if (min !== null) return `${min} or later`;
  if (max !== null) return `${max} or earlier`;
  return "";
}

function gradYear(profile: Profile, job: EligibilityJob): Criterion {
  const label = "Graduation year";
  const { grad_year_min: min, grad_year_max: max } = job;
  if (min === null && max === null) return { key: "grad_year", label, mark: "unknown", text: "The posting doesn't state a graduation year." };
  const window = formatWindow(min, max);
  if (profile.grad_year === null) return { key: "grad_year", label, mark: "unknown", text: `Wants graduates of ${window}. Add your graduation year to your profile.` };
  const year = profile.grad_year;
  if ((min !== null && year < min) || (max !== null && year > max)) {
    return {
      key: "grad_year",
      label,
      mark: "no",
      text: `Graduation year ${year} is outside ${window}.`,
      reason: `graduation year ${year} is outside ${window}`,
    };
  }
  return { key: "grad_year", label, mark: "yes", text: `Graduation year ${year} is inside ${window}.` };
}

function languages(profile: Profile, job: EligibilityJob): Criterion {
  const label = "Languages";
  const name = (code: string) => LANGUAGE_NAMES[code] ?? code.toUpperCase();
  if (job.languages_required.length === 0) return { key: "languages", label, mark: "unknown", text: "The posting doesn't state a required language." };
  const needed = job.languages_required.map(name).join(", ");
  if (profile.languages.length === 0) return { key: "languages", label, mark: "unknown", text: `Needs ${needed}. Add your languages to your profile.` };
  const missing = job.languages_required.filter((code) => !profile.languages.includes(code));
  if (missing.length > 0) {
    const list = missing.map(name).join(", ");
    return { key: "languages", label, mark: "no", text: `Needs ${list}, which isn't in your profile.`, reason: `${list} is required` };
  }
  return { key: "languages", label, mark: "yes", text: `You speak ${needed}.` };
}

function country(profile: Profile, job: EligibilityJob): Criterion {
  const label = "Country";
  const where = job.countries.map((code) => COUNTRY_NAMES[code] ?? code).join(" / ");
  if (job.countries.length === 0) return { key: "country", label, mark: "unknown", text: "The posting's country is unclear." };
  if (!job.countries.some((code) => profile.countries.includes(code))) {
    return { key: "country", label, mark: "no", text: `In ${where}, outside the countries in your profile.`, reason: `it is in ${where}, outside your countries` };
  }
  return { key: "country", label, mark: "yes", text: `In ${where}, one of your countries.` };
}

// The profile has no visa field, so this can't be a yes or no for the person:
// it is a pointer to check, unless the company says it sponsors.
function visa(job: EligibilityJob): Criterion {
  const label = "Visa / right to work";
  if (job.visa_sponsorship === "yes") return { key: "visa", label, mark: "yes", text: "Sponsors visas." };
  if (job.visa_sponsorship === "no") return { key: "visa", label, mark: "unknown", text: "No sponsorship: check you have the right to work there." };
  return { key: "visa", label, mark: "unknown", text: "Check right to work: the posting doesn't say." };
}

/**
 * ✗ if any criterion is ✗. ✓ if none is ✗ or ?, and graduation year or
 * languages is ✓. Otherwise ?. The visa line is shown but not counted: the
 * profile can't answer it, so it would make every verdict "unclear". The
 * country line counts only when the profile lists countries.
 */
export function checkEligibility(profile: Profile, job: EligibilityJob): Verdict {
  const counted = [gradYear(profile, job), languages(profile, job)];
  if (profile.countries.length > 0) counted.push(country(profile, job));
  const criteria = [...counted, visa(job)];

  const failed = counted.filter((item) => item.mark === "no");
  let overall: Mark = "unknown";
  if (failed.length > 0) overall = "no";
  else if (counted.every((item) => item.mark !== "unknown") && counted.some((item) => item.key !== "country" && item.mark === "yes")) overall = "yes";

  const summary =
    overall === "yes"
      ? "You can apply"
      : overall === "no"
        ? `You can't apply: ${failed.map((item) => item.reason).join("; ")}`
        : "Unclear";
  return { overall, criteria, summary };
}

export const MARK_GLYPH: Record<Mark, string> = { yes: "✓", no: "✗", unknown: "?" };
