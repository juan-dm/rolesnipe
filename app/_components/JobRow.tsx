// One job in a list, as a row. The columns are the eligibility facts the AI
// read from the posting (graduation year, languages, visa, deadline), in the
// same place on every row so a list can be scanned down. The title links to the
// company's own posting. Everything but the title and company is a guide, not
// the posting: a dash means we have no answer (missingText says why).
import Link from "next/link";
import { SaveButton } from "./SaveButton";
import { SavedBy } from "./SavedCounts";
import { missingText } from "../../lib/public/job-facts";
import { deadlineIsSoon, formatDate, formatPay, formatStart, LANGUAGE_NAMES, LEVEL_LABELS, safeHttpUrl, type PublicJob } from "../../lib/public/jobs";

/** Grid shared with the header row in JobsView, so the columns line up. */
export const JOB_GRID = "md:grid-cols-[minmax(0,1fr)_5.5rem_7.5rem_8rem_6.5rem_4.5rem]";

export { deadlineIsSoon };

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="text-sm">
      <span className="text-muted md:sr-only">{label} </span>
      {children}
    </div>
  );
}

function Dash({ job }: { job: PublicJob }) {
  return (
    <span className="text-muted">
      <span aria-hidden="true">–</span>
      <span className="sr-only">{missingText(job)}</span>
    </span>
  );
}

export function JobRow({ job, showCompany = true, today }: { job: PublicJob; showCompany?: boolean; today?: string }) {
  const applyUrl = safeHttpUrl(job.url);
  const where = job.cities.length > 0 ? job.cities.join(", ") : job.location;
  const languages = job.languages_required.map((code) => LANGUAGE_NAMES[code] ?? code.toUpperCase());
  const graduating =
    job.grad_year_min === null || job.grad_year_max === null
      ? null
      : job.grad_year_min === job.grad_year_max
        ? `${job.grad_year_min}`
        : `${job.grad_year_min}–${job.grad_year_max}`;
  const soon = job.deadline && today ? deadlineIsSoon(job.deadline, today) : false;
  const details = [
    job.start_date && `starts ${formatStart(job.start_date)}`,
    job.duration_months && `${job.duration_months} months`,
    job.work_mode !== "not_stated" && (job.work_mode === "onsite" ? "on site" : job.work_mode),
    job.student_agreement === "required" && "university agreement needed",
    job.salary_min !== null &&
      job.salary_currency &&
      job.salary_period &&
      formatPay({ min: job.salary_min, max: job.salary_max ?? job.salary_min, currency: job.salary_currency, period: job.salary_period }),
  ].filter(Boolean);

  return (
    <article className={`grid gap-x-4 gap-y-1.5 border-b border-rule py-3.5 ${JOB_GRID}`}>
      <div className="min-w-0">
        <h3 className="-my-1 font-semibold leading-snug">
          {applyUrl ? (
            <a data-track="apply" href={applyUrl} target="_blank" rel="noopener noreferrer" className="inline-block py-1 underline decoration-transparent hover:decoration-foreground">
              {job.title}
            </a>
          ) : (
            job.title
          )}
        </h3>
        <p className="mt-0.5 text-sm text-muted">
          <span className="font-medium text-foreground">{LEVEL_LABELS[job.level]}</span>
          {showCompany && (
            <>
              {", "}
              <Link href={`/companies/${job.company_slug}`} className="inline-block py-1 underline decoration-rule hover:decoration-foreground">
                {job.company_name}
              </Link>
            </>
          )}
          {where ? `, ${where}` : ""}
        </p>
        {(details.length > 0 || job.stack.length > 0) && (
          <p className="mt-0.5 text-sm text-muted">
            {details.join(", ").replace(/^./, (c) => c.toUpperCase())}
            {details.length > 0 && job.stack.length > 0 ? ". " : ""}
            {job.stack.length > 0 && <>Stack: {job.stack.slice(0, 6).join(", ")}</>}
          </p>
        )}
        <SavedBy jobId={job.id} />
      </div>
      <Cell label="Graduating">{graduating ?? <Dash job={job} />}</Cell>
      <Cell label="Languages">{languages.length > 0 ? languages.join(", ") : <Dash job={job} />}</Cell>
      <Cell label="Visa">
        {job.visa_sponsorship === "yes" ? "Sponsors visas" : job.visa_sponsorship === "no" ? "Right to work needed" : <Dash job={job} />}
      </Cell>
      <Cell label="Apply by">
        {job.deadline ? <span className={soon ? "marker px-1 font-semibold" : ""}>{formatDate(job.deadline)}</span> : <Dash job={job} />}
      </Cell>
      <div className="md:justify-self-end">
        <SaveButton job={job} />
      </div>
    </article>
  );
}
