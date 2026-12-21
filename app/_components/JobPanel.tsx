// The detail panel on /search: everything the AI read from the posting as a
// checklist, the "can I apply?" result and the big Apply button (the only way
// out to the company's own page). Server component, so a selected job is in
// the address (&job=<id>) and the panel works without JavaScript. Never shows
// the job description.
import Link from "next/link";
import { CanApply } from "./CanApply";
import { CompanyLogo } from "./CompanyLogo";
import { LEVEL_TONE } from "./JobCard";
import { PanelFrame } from "./PanelFrame";
import { SaveButton } from "./SaveButton";
import { gradText, languagesText, modeText, payText, visaText, whereText } from "../../lib/public/job-facts";
import { deadlineIsSoon, formatDate, formatStart, LEVEL_LABELS, safeHttpUrl, type PublicJob } from "../../lib/public/jobs";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 border-b border-rule py-2.5 text-sm last:border-b-0">
      <dt className="text-muted">{label}</dt>
      <dd>{children ?? <span className="text-muted">not stated</span>}</dd>
    </div>
  );
}

const NOT_STATED = <span className="text-muted">not stated</span>;

export function JobPanel({ job, today, closeHref }: { job: PublicJob; today: string; closeHref: string }) {
  const applyUrl = safeHttpUrl(job.url);
  const soon = job.deadline !== null && deadlineIsSoon(job.deadline, today);
  const agreement =
    job.student_agreement === "required" ? "Required (a university agreement)" : job.student_agreement === "not_required" ? "Not needed" : null;
  const text = (value: string | null) => value ?? NOT_STATED;

  return (
    <PanelFrame closeHref={closeHref} labelledBy="job-panel-title" jobId={job.id}>
      <div className="flex items-center justify-between gap-3">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${LEVEL_TONE[job.level]}`}>{LEVEL_LABELS[job.level]}</span>
        <Link href={closeHref} scroll={false} className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 px-4 text-sm font-semibold hover:bg-foreground/5 xl:min-h-9">
          Close<span className="sr-only"> job details</span>
        </Link>
      </div>

      <div className="mt-4 flex items-start gap-3">
        <CompanyLogo name={job.company_name} slug={job.company_slug} size={52} />
        <div className="min-w-0">
          <h2 id="job-panel-title" className="text-xl font-semibold leading-snug">
            {job.title}
          </h2>
          <p className="mt-1 text-sm text-muted">
            <Link href={`/companies/${job.company_slug}`} className="inline-block py-1 text-foreground underline decoration-rule hover:decoration-foreground">
              {job.company_name}
            </Link>
            {whereText(job) ? ` · ${whereText(job)}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <CanApply job={job} variant="panel" />
      </div>

      <h3 className="mt-6 text-sm font-semibold">What the posting asks for</h3>
      <dl className="mt-1">
        <Row label="Graduating">{text(gradText(job))}</Row>
        <Row label="Languages">{text(languagesText(job))}</Row>
        <Row label="Visa / right to work">{text(visaText(job))}</Row>
        <Row label="University agreement">{text(agreement)}</Row>
        <Row label="Apply by">
          {job.deadline ? (
            <span className={soon ? "marker -mx-1 rounded-sm px-1 font-semibold" : ""}>
              {formatDate(job.deadline)}
              {soon && <span className="sr-only"> (soon)</span>}
            </span>
          ) : (
            NOT_STATED
          )}
        </Row>
        <Row label="Start">{job.start_date ? formatStart(job.start_date) : NOT_STATED}</Row>
        <Row label="Duration">{job.duration_months ? `${job.duration_months} months` : NOT_STATED}</Row>
        <Row label="Work mode">{text(modeText(job))}</Row>
        <Row label="Pay">{text(payText(job))}</Row>
        <Row label="Stack">
          {job.stack.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {job.stack.slice(0, 12).map((item) => (
                <li key={item} className="rounded-full bg-background px-2 py-0.5 text-xs ring-1 ring-rule">
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            NOT_STATED
          )}
        </Row>
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        {applyUrl ? (
          <a
            href={applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-accent px-6 text-[19px] font-bold text-on-accent hover:brightness-95"
          >
            Apply on {job.company_name}
            <span className="sr-only"> (opens the company&apos;s page in a new tab)</span>
          </a>
        ) : (
          <p className="text-sm text-muted">This posting has no usable link.</p>
        )}
        <SaveButton job={job} />
      </div>
      <p className="mt-4 text-xs text-muted">
        These details were read from the posting by an AI and can be wrong. Check the company&apos;s own page before you apply.
      </p>
    </PanelFrame>
  );
}
