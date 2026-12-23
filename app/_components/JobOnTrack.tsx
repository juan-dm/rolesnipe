// The job being saved, inside the logo's scan frame, above the steps it will
// move through on /saved. Before sign-in the first step is only outlined; once
// the job is saved it is filled and checked. Shown in the sign-up panel and on
// the page right after sign-in, so both read as one thing.
import { BOARD_COLUMNS, STATUS_LABELS } from "../../lib/account/board";
import type { PendingSave } from "../../lib/account/pending-save";
import { CompanyLogo } from "./CompanyLogo";

const CORNERS = [
  "left-0 top-0 rounded-tl-xl border-l-[3px] border-t-[3px]",
  "right-0 top-0 rounded-tr-xl border-r-[3px] border-t-[3px]",
  "bottom-0 left-0 rounded-bl-xl border-b-[3px] border-l-[3px]",
  "bottom-0 right-0 rounded-br-xl border-b-[3px] border-r-[3px]",
];

export function JobOnTrack({ job, saved }: { job: Pick<PendingSave, "title" | "company_name" | "company_slug">; saved: boolean }) {
  return (
    <div>
      <div className="relative p-2.5">
        {CORNERS.map((corner) => (
          <span key={corner} aria-hidden="true" className={`absolute size-5 border-accent ${corner}`} />
        ))}
        <div className="flex items-center gap-3 rounded-lg bg-surface p-3 text-foreground">
          <span aria-hidden="true" className="flex">
            <CompanyLogo name={job.company_name} slug={job.company_slug} size={40} />
          </span>
          <span className="min-w-0">
            <span className="line-clamp-2 break-words text-[15px] font-semibold leading-snug">{job.title}</span>
            <span className="block truncate text-sm text-muted">{job.company_name}</span>
          </span>
        </div>
      </div>
      {/* A picture of the tracker. The benefits list says the same in words. */}
      <ol aria-hidden="true" className="mt-5 grid grid-cols-4 text-center text-xs">
        {BOARD_COLUMNS.map((status, index) => {
          const first = index === 0;
          return (
            <li key={status} className="relative flex flex-col items-center gap-1.5">
              {!first && <span className="absolute right-1/2 top-2.5 mr-3.5 h-0.5 w-[calc(100%-1.75rem)] -translate-y-1/2 rounded-full bg-on-forest/25" />}
              <span
                className={`flex size-5 items-center justify-center rounded-full border-2 ${first ? "border-accent" : "border-on-forest/40"} ${first && saved ? "bg-accent text-on-accent" : ""}`}
              >
                {first && saved && (
                  <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3.5 8.5l3 3 6-7" />
                  </svg>
                )}
              </span>
              <span className={first ? "font-semibold" : "opacity-80"}>{STATUS_LABELS[status]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
