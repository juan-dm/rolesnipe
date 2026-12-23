/**
 * The facts a job card and the detail panel both show, as short plain text
 * (null = the posting doesn't say). One place, so the card and the panel never
 * word the same fact differently. Tested in tests/public/job-facts.test.ts.
 */
import { formatWindow } from "./eligibility";
import { formatPay, LANGUAGE_NAMES, type PublicJob } from "./jobs";

export function gradText(job: PublicJob): string | null {
  const text = formatWindow(job.grad_year_min, job.grad_year_max);
  return text === "" ? null : text;
}

export function languagesText(job: PublicJob): string | null {
  return job.languages_required.length === 0 ? null : job.languages_required.map((code) => LANGUAGE_NAMES[code] ?? code.toUpperCase()).join(", ");
}

export function visaText(job: PublicJob): string | null {
  return job.visa_sponsorship === "yes" ? "Sponsors visas" : job.visa_sponsorship === "no" ? "Right to work needed" : null;
}

/** "Berlin" or "Berlin, Munich"; falls back to the posting's own location text. */
export function whereText(job: PublicJob): string | null {
  return job.cities.length > 0 ? job.cities.join(", ") : job.location;
}

export function modeText(job: PublicJob): string | null {
  return job.work_mode === "not_stated" ? null : job.work_mode === "onsite" ? "On site" : job.work_mode[0].toUpperCase() + job.work_mode.slice(1);
}

export function payText(job: PublicJob): string | null {
  if (job.salary_min === null || !job.salary_currency || !job.salary_period) return null;
  return formatPay({ min: job.salary_min, max: job.salary_max ?? job.salary_min, currency: job.salary_currency, period: job.salary_period });
}

/**
 * What to show for a detail we don't have. The AI read the whole posting, so
 * its gaps mean the posting doesn't say. The local rules only catch plain
 * wording and never read pay, stack or start date, so their gaps mean nothing.
 */
export function missingText(job: Pick<PublicJob, "prompt_version">): string {
  return job.prompt_version?.startsWith("local") ? "check posting" : "not stated";
}
