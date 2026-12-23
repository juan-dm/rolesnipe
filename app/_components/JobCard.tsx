// One job in a list, as a soft card. The facts people filter on (graduation
// year, languages, visa, deadline) sit in the same four slots on every card so
// a list can be scanned; an empty slot says "not stated", or "check posting"
// when only the local rules read it (missingText).
// Server component. The whole card is one link (the title link is stretched
// over it): to the side panel when `href` is given (search), otherwise to the
// company's own posting. The company link and Save button sit above that link.
import Link from "next/link";
import { CanApply } from "./CanApply";
import { CompanyLogo } from "./CompanyLogo";
import { SaveButton } from "./SaveButton";
import { SavedBy } from "./SavedCounts";
import { gradText, languagesText, missingText, modeText, visaText, whereText } from "../../lib/public/job-facts";
import { deadlineIsSoon, formatDate, LEVEL_LABELS, safeHttpUrl, type Level, type PublicJob } from "../../lib/public/jobs";

/** Pastel tags (colours from globals.css), so the level reads at a glance without relying on colour alone: the word is there too. */
export const LEVEL_TONE: Record<Level, string> = {
  intern: "bg-[var(--sage)]",
  graduate: "bg-[var(--sand)]",
  junior: "bg-accent-soft",
  other: "bg-rule",
};

function Fact({ label, value, missing, strong }: { label: string; value: string | null; missing: string; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm leading-snug">
        {value === null ? (
          <span className="text-muted">{missing}</span>
        ) : (
          <span className={strong ? "marker -mx-1 rounded-sm px-1 font-semibold" : ""}>
            {value}
            {strong && <span className="sr-only"> (soon)</span>}
          </span>
        )}
      </dd>
    </div>
  );
}

export function JobCard({
  job,
  today,
  href,
  selected = false,
  showCompany = true,
}: {
  job: PublicJob;
  today: string;
  /** Where the card leads (the side panel). Left out: the company's own posting, in a new tab. */
  href?: string;
  selected?: boolean;
  showCompany?: boolean;
}) {
  const applyUrl = safeHttpUrl(job.url);
  const soon = job.deadline !== null && deadlineIsSoon(job.deadline, today);
  const place = [whereText(job), modeText(job)].filter(Boolean).join(" · ");
  const titleClass = "text-[17px] font-semibold leading-snug after:absolute after:inset-0 after:content-[''] hover:underline";

  return (
    <article
      aria-current={selected ? "true" : undefined}
      className={`relative rounded-2xl border bg-surface p-4 shadow-[0_1px_0_rgba(22,25,26,0.04)] transition-colors hover:border-foreground/40 sm:p-5 ${selected ? "border-foreground ring-1 ring-foreground" : "border-rule"}`}
    >
      <div className="flex items-start gap-3">
        <CompanyLogo name={job.company_name} slug={job.company_slug} size={44} />
        <div className="min-w-0 flex-1">
          <h3>
            {href ? (
              <Link id={`job-result-${job.id}`} href={href} scroll={false} className={titleClass}>
                {job.title}
              </Link>
            ) : applyUrl ? (
              <a data-count="apply" href={applyUrl} target="_blank" rel="noopener noreferrer" className={titleClass}>
                {job.title}
                <span className="sr-only"> (opens the company&apos;s page)</span>
              </a>
            ) : (
              <span className={titleClass}>{job.title}</span>
            )}
          </h3>
          <p className="mt-0.5 text-sm text-muted">
            {showCompany && (
              <Link href={`/companies/${job.company_slug}`} className="relative z-10 inline-block py-1 text-foreground underline decoration-rule hover:decoration-foreground">
                {job.company_name}
              </Link>
            )}
            {showCompany && place ? " · " : ""}
            {place}
          </p>
        </div>
        <span className="relative z-10 shrink-0">
          <SaveButton job={job} returnTo={href} />
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${LEVEL_TONE[job.level]}`}>{LEVEL_LABELS[job.level]}</span>
        <CanApply job={job} variant="card" />
        <SavedBy jobId={job.id} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-rule pt-3 sm:grid-cols-4">
        <Fact missing={missingText(job)} label="Graduating" value={gradText(job)} />
        <Fact missing={missingText(job)} label="Languages" value={languagesText(job)} />
        <Fact missing={missingText(job)} label="Visa" value={visaText(job)} />
        <Fact missing={missingText(job)} label="Apply by" value={job.deadline ? formatDate(job.deadline) : null} strong={soon} />
      </dl>
    </article>
  );
}
