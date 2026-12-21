// /search: type what you want in plain words ("SWE internship in Berlin"),
// see it understood as removable tags, pick a card, read the details beside the
// list. Everything is in the address (?q=…&level=…&job=<id>), so every result
// and every open job is a link. Not for search engines and not in the sitemap.
// The shell is built ahead of time; the results are rendered per request under
// <Suspense> because they read the address.
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { FilterRail } from "../_components/FilterRail";
import { JobCard } from "../_components/JobCard";
import { JobPanel } from "../_components/JobPanel";
import { ProfileProvider } from "../_components/ProfileProvider";
import { SavedCountsProvider } from "../_components/SavedCounts";
import { SearchBar } from "../_components/SearchBar";
import { earlyCareer, type Filters } from "../../lib/public/jobs";
import { getPublicJobs } from "../../lib/public/queries";
import { NEXT_LIMIT_STEP, resultLimit, runSearch, searchHref, selectedJobId } from "../../lib/public/search";
import { queryWithout, queryWithoutWord } from "../../lib/public/search-intent";

export const metadata: Metadata = { title: "Search roles", robots: { index: false, follow: false } };

type Raw = Record<string, string | string[] | undefined>;

/** The filters in the address as hidden fields, so a new text search keeps them. */
function filterFields(raw: Raw): [string, string][] {
  const fields: [string, string][] = [];
  for (const name of ["level", "year", "lang", "visa", "mode", "sort"]) {
    for (const value of [raw[name]].flat()) if (value) fields.push([name, value]);
  }
  return fields;
}

function Tag({ label, href, ignored }: { label: string; href: string; ignored?: boolean }) {
  return (
    <li>
      <Link
        href={href}
        title={ignored ? "Ignored: the filters on the left decide this" : undefined}
        className={`inline-flex min-h-9 items-center gap-2 rounded-full border border-foreground/30 bg-surface py-1 pl-3.5 pr-2.5 text-sm hover:border-foreground ${ignored ? "text-muted line-through" : ""}`}
      >
        {label}
        <span aria-hidden="true" className="text-base leading-none text-muted">×</span>
        <span className="sr-only">: remove{ignored ? " (ignored, the filters decide this)" : ""}</span>
      </Link>
    </li>
  );
}

async function Results({ searchParams }: { searchParams: Promise<Raw> }) {
  const raw = await searchParams;
  await connection();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const allJobs = await getPublicJobs();
  const result = runSearch(allJobs, raw, today);
  const { intent } = result;
  const limit = resultLimit(raw);
  // The address only carries a limit once someone asked for more than the first page.
  const keepLimit = limit > NEXT_LIMIT_STEP ? limit : null;
  const shown = result.jobs.slice(0, limit);
  const selectedId = selectedJobId(raw);
  const selected = selectedId === null ? null : (earlyCareer(allJobs).find((job) => job.id === selectedId) ?? null);
  const filterForForm: Filters = result.addressFilters;
  const hidden = result.q ? { q: result.q } : undefined;
  const hasTags = intent.facets.length > 0 || intent.leftover.length > 0;

  return (
    <ProfileProvider>
      <div className="flex flex-col gap-5">
        <SearchBar q={result.q} keep={filterFields(raw)} />
        {hasTags && (
          <div>
            <p className="mb-2 text-sm text-muted">What I understood. Remove a tag to widen the search.</p>
            <ul className="flex flex-wrap gap-2">
              {intent.facets.map((facet) => (
                <Tag
                  key={`${facet.kind}-${facet.label}`}
                  label={facet.label}
                  href={searchHref(raw, { q: queryWithout(intent, facet) })}
                  ignored={result.overridden.has(facet.kind)}
                />
              ))}
              {intent.leftover.map((word) => (
                <Tag key={`word-${word}`} label={`Contains “${word}”`} href={searchHref(raw, { q: queryWithoutWord(intent, word) })} />
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_25rem]">
          <FilterRail filters={filterForForm} path="/search" thisYear={now.getUTCFullYear()} hidden={hidden} />

          <section aria-label="Results" className="min-w-0">
            <h2 className="mb-3 text-sm text-muted" aria-live="polite">
              <span className="numeral text-xl text-foreground">{result.jobs.length}</span> {result.jobs.length === 1 ? "role" : "roles"}
              {result.q ? <> for “{result.q}”</> : null}
            </h2>
            {shown.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-foreground/30 p-6 text-sm">
                No role matches. Remove a tag or a filter, or try fewer words. Visa sponsorship and way of working only match jobs that say so; the other filters keep jobs that state nothing on that point.
              </p>
            ) : (
              <SavedCountsProvider jobIds={shown.map((job) => job.id)}>
                <ul className="flex flex-col gap-3">
                  {shown.map((job) => (
                    <li key={job.id}>
                      <JobCard job={job} today={today} href={searchHref(raw, { job: job.id, limit: keepLimit })} selected={job.id === selectedId} />
                    </li>
                  ))}
                </ul>
                {result.jobs.length > shown.length && (
                  <p className="mt-5 text-center">
                    <Link
                      href={searchHref(raw, { limit: limit + NEXT_LIMIT_STEP, job: selectedId })}
                      scroll={false}
                      className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 bg-surface px-6 text-sm font-semibold hover:border-foreground"
                    >
                      Show more ({result.jobs.length - shown.length} left)
                    </Link>
                  </p>
                )}
              </SavedCountsProvider>
            )}
          </section>

          {selected ? (
            <JobPanel job={selected} today={today} closeHref={searchHref(raw, { limit: keepLimit })} />
          ) : (
            <aside aria-hidden="true" className="hidden rounded-2xl border border-dashed border-foreground/25 p-6 text-sm text-muted xl:sticky xl:top-4 xl:block xl:self-start">
              Pick a role to see what it asks for and whether you can apply.
            </aside>
          )}
        </div>
      </div>
    </ProfileProvider>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="flex flex-col gap-5">
      {/* Big on purpose: the heading is part of the page shell, so it is what paints first and counts as the page's largest element, not a streamed card. */}
      <h1 className="display text-4xl sm:text-6xl">
        Find a <span className="serif">role</span> you can apply to
      </h1>
      <Suspense fallback={<div className="min-h-[40rem] text-sm text-muted">Loading…</div>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
