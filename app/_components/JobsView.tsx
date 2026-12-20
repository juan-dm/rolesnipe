// The part of a page that depends on the address's filters: the filter form
// and the filtered list. It reads `searchParams` (a request-time value), so
// pages render it inside <Suspense> and keep the header and numbers static.
// `jobs` is the page's whole early-career set; the filters narrow it.
import { connection } from "next/server";
import { activeFilterCount, applyFilters, isFiltered, parseFilters, type PublicJob } from "../../lib/public/jobs";
import { listAddress } from "../../lib/public/list-address";
import { FilterForm } from "./FilterForm";
import Link from "next/link";
import { JOB_GRID, JobRow } from "./JobRow";
import { SavedCountsProvider } from "./SavedCounts";
import { UseMyProfile } from "./UseMyProfile";

export async function JobsView({
  jobs,
  searchParams,
  path,
  showCompany = true,
  share,
  hidden,
}: {
  jobs: PublicJob[];
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  path: string;
  showCompany?: boolean;
  /** Where "Share this list" points (role and city slugs); left out: no share link. */
  share?: { role?: string; city?: string };
  /** Address parts the filter form keeps when it reloads the page (used by /list). */
  hidden?: Record<string, string>;
}) {
  const filters = parseFilters(await searchParams);
  // "Today" must be the visitor's today, not the day of the build: wait for a
  // real request before reading the clock (Next.js refuses new Date() during
  // prerendering otherwise).
  await connection();
  const now = new Date();
  const shown = applyFilters(jobs, filters, now.toISOString().slice(0, 10));
  const today = now.toISOString().slice(0, 10);
  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[13.5rem_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-4 lg:self-start">
        {/* Phones: a "Filters" button opens the form. A hidden checkbox does the opening, so it needs no JavaScript
            and the page stays static. From lg up the form is always shown and the button is hidden. Open when a filter is on. */}
        <input type="checkbox" id="filters-toggle" className="peer sr-only" defaultChecked={isFiltered(filters)} />
        <label
          htmlFor="filters-toggle"
          className="flex cursor-pointer items-center border border-foreground/40 px-3 py-2.5 text-sm font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground peer-checked:mb-4 lg:hidden"
        >
          <span>{activeFilterCount(filters) > 0 ? `Filters (${activeFilterCount(filters)})` : "Filters"}</span>
        </label>
        <div className="hidden flex-col gap-4 peer-checked:flex lg:flex">
          <FilterForm filters={filters} path={path} thisYear={now.getUTCFullYear()} hidden={hidden} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <UseMyProfile path={path} hidden={hidden} />
            {share && (
              <Link href={listAddress(filters, share)} className="text-sm underline">
                Share this list
              </Link>
            )}
          </div>
        </div>
      </aside>
      <section aria-label="Jobs" className="min-w-0">
        <h2 className="mb-2 text-sm text-muted">
          {shown.length === jobs.length ? `${shown.length} roles` : `${shown.length} of ${jobs.length} roles match`}
        </h2>
        {shown.length === 0 ? (
          <p className="border border-dashed border-foreground/30 p-6 text-sm">
            No role matches these filters. Try removing one. Visa sponsorship and way of working only match jobs that say so; the other filters keep jobs that state nothing on that point.
          </p>
        ) : (
          <SavedCountsProvider jobIds={shown.map((job) => job.id)}>
            <div className={`hidden gap-x-4 border-y border-foreground py-1.5 text-xs font-semibold md:grid ${JOB_GRID}`} aria-hidden="true">
              <span>Role</span>
              <span>Graduating</span>
              <span>Languages</span>
              <span>Visa</span>
              <span>Apply by</span>
              <span />
            </div>
            {shown.map((job) => (
              <JobRow key={job.id} job={job} showCompany={showCompany} today={today} />
            ))}
          </SavedCountsProvider>
        )}
      </section>
    </div>
  );
}
