// The hero visual: one real job as a card, tilted a little and cropped at the
// fold, showing what the site adds to a posting (who can apply). The tilt is
// plain CSS (home.css); HomeMotion floats it gently when motion is allowed.
import Link from "next/link";
import { CompanyLogo } from "./CompanyLogo";
import { missingText } from "../../lib/public/job-facts";
import { formatDate, LANGUAGE_NAMES, LEVEL_LABELS, safeHttpUrl, type PublicJob } from "../../lib/public/jobs";

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="shrink-0 text-accent-ink">
      <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Fact({ label, value, stated }: { label: string; value: string; stated: boolean }) {
  return (
    <div className="rounded-xl border border-rule bg-background/60 px-3 py-2.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold">
        {stated && <Check />}
        <span className="truncate">{value}</span>
      </dd>
    </div>
  );
}

export function HeroJobCard({ job }: { job: PublicJob }) {
  const applyUrl = safeHttpUrl(job.url);
  const years =
    job.grad_year_min === null || job.grad_year_max === null
      ? null
      : job.grad_year_min === job.grad_year_max
        ? `${job.grad_year_min}`
        : `${job.grad_year_min}–${job.grad_year_max}`;
  const languages = job.languages_required.map((code) => LANGUAGE_NAMES[code] ?? code.toUpperCase()).join(", ");
  const missing = missingText(job) === "not stated" ? "Not stated" : "Check posting";
  const visa = job.visa_sponsorship === "yes" ? "Sponsored" : job.visa_sponsorship === "no" ? "Not sponsored" : missing;
  const title = applyUrl ? (
    <a data-track="apply" href={applyUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-transparent hover:decoration-foreground">
      {job.title}
    </a>
  ) : (
    job.title
  );

  return (
    <div className="home-stage">
      <article data-float className="home-tilt home-card mx-auto w-full max-w-[34rem] rounded-3xl border border-rule bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <CompanyLogo name={job.company_name} slug={job.company_slug} size={44} />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 min-h-[3.1rem] text-lg leading-snug font-semibold">{title}</p>
            <p className="truncate text-sm text-muted">
              <Link href={`/companies/${job.company_slug}`} className="underline decoration-rule hover:decoration-foreground">
                {job.company_name}
              </Link>
              {" · "}
              {job.cities[0]} · {LEVEL_LABELS[job.level]}
            </p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2.5">
          <Fact label="Graduating" value={years ?? missing} stated={years !== null} />
          <Fact label="Languages" value={languages || missing} stated={languages !== ""} />
          <Fact label="Visa" value={visa} stated={job.visa_sponsorship !== "not_stated"} />
          <Fact label="Deadline" value={job.deadline ? formatDate(job.deadline) : missing} stated={job.deadline !== null} />
        </dl>
        <p className="marker mt-4 inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold">
          <Check />
          {years ? `Open to ${years} graduates` : "Eligibility read from the posting"}
        </p>
        <p className="mt-6 h-24 text-sm text-muted" aria-hidden="true">
          Read from the company&apos;s own posting. Check it before you apply.
        </p>
      </article>
    </div>
  );
}
