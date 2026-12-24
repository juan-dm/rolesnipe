// The part of a page that depends on the address's filters: the filter form
// and the filtered list of job cards. It reads `searchParams` (a request-time
// value), so pages render it inside <Suspense> and keep the header and numbers
// static. `jobs` is the page's whole early-career set; the filters narrow it.
import { connection } from "next/server";
import { applyFilters, citiesOf, parseFilters, type PublicJob } from "../../lib/public/jobs";
import { toListJob } from "../../lib/public/my-list";
import type { HideableGroup } from "./FilterForm";
import { FilterRail } from "./FilterRail";
import { JobCard } from "./JobCard";
import { MyList, MyListItem } from "./MyList";
import { ProfileProvider } from "./ProfileProvider";
import { SavedCountsProvider } from "./SavedCounts";

export async function JobsView({
  jobs,
  searchParams,
  path,
  showCompany = true,
  share,
  hidden,
  hide = [],
}: {
  jobs: PublicJob[];
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  path: string;
  showCompany?: boolean;
  /** Where "Share this list" points (role and city slugs); left out: no share link. */
  share?: { role?: string; city?: string };
  /** Address parts the filter form keeps when it reloads the page (used by /list). */
  hidden?: Record<string, string>;
  /** Filter groups the path already fixes (role, city): not shown and ignored in the address. */
  hide?: HideableGroup[];
}) {
  const parsed = parseFilters(await searchParams);
  // A group the path fixes can't also be filtered (/list?role=data uses "role" for its own slug).
  // Tech or growth is a choice /search offers, not these pages: they show every role the company or list has.
  const filters = { ...parsed, group: null, roles: hide.includes("role") ? [] : parsed.roles, cities: hide.includes("city") ? [] : parsed.cities };
  // "Today" must be the visitor's today, not the day of the build: wait for a
  // real request before reading the clock (Next.js refuses new Date() during
  // prerendering otherwise).
  await connection();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const shown = applyFilters(jobs, filters, today);
  return (
    <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <FilterRail filters={filters} path={path} thisYear={now.getUTCFullYear()} hidden={hidden} share={share} hide={hide} cities={citiesOf(jobs).slice(0, 12)} />
      <section aria-label="Jobs" className="min-w-0">
        <h2 className="mb-3 text-sm text-muted">
          <span className="numeral text-xl text-foreground">{shown.length}</span>{" "}
          {shown.length === jobs.length ? "roles" : `of ${jobs.length} roles match`}
        </h2>
        {shown.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-foreground/30 p-6 text-sm">
            No role matches these filters. Try removing one. Visa sponsorship, way of working and deadline only match jobs that say so; the other filters keep jobs that state nothing on that point.
          </p>
        ) : (
          <ProfileProvider>
            <SavedCountsProvider jobIds={shown.map((job) => job.id)}>
              <MyList key={shown.map((job) => job.id).join()} jobs={shown.map(toListJob)}>
                <ul className="flex flex-col gap-3">
                  {shown.map((job) => (
                    <MyListItem key={job.id} id={job.id}>
                      <JobCard job={job} today={today} showCompany={showCompany} />
                    </MyListItem>
                  ))}
                </ul>
              </MyList>
            </SavedCountsProvider>
          </ProfileProvider>
        )}
      </section>
    </div>
  );
}
