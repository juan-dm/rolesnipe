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
import { BigTechProgrammes } from "../_components/BigTechProgrammes";
import { FilterRail } from "../_components/FilterRail";
import { JobCard } from "../_components/JobCard";
import { JobPanel } from "../_components/JobPanel";
import { MyList, MyListItem } from "../_components/MyList";
import { ProfileProvider } from "../_components/ProfileProvider";
import { SavedCountsProvider } from "../_components/SavedCounts";
import { SearchBar } from "../_components/SearchBar";
import { citiesOf, earlyCareer, shownGroup, type Filters } from "../../lib/public/jobs";
import { toListJob } from "../../lib/public/my-list";
import { getPublicJobs } from "../../lib/public/queries";
import { fetchDescriptionScores } from "../../lib/public/description-scores";
import { groupTabs, openingAddress, parseSearchQuery, resultWindow, runSearch, searchHref, selectedJobId, sortChoice, type GroupTab } from "../../lib/public/search";
import { createPublicClient } from "../../lib/supabase-public";
import { queryWithout } from "../../lib/public/search-rank";

export const metadata: Metadata = { title: "Search roles", robots: { index: false, follow: false } };

type Raw = Record<string, string | string[] | undefined>;

/** The filters in the address as hidden fields, so a new text search keeps them. */
function filterFields(raw: Raw): [string, string][] {
  const fields: [string, string][] = [];
  for (const name of ["group", "level", "year", "lang", "visa", "mode", "role", "country", "city", "closes", "sort"]) {
    for (const value of [raw[name]].flat()) if (value) fields.push([name, value]);
  }
  return fields;
}

function Tag({ label, href, note, dim }: { label: string; href: string; note?: string; dim?: boolean }) {
  return (
    <li>
      <Link
        href={href}
        title={note}
        className={`inline-flex min-h-9 items-center gap-2 rounded-full border border-foreground/30 bg-surface py-1 pl-3.5 pr-2.5 text-sm hover:border-foreground ${dim ? "text-muted" : ""}`}
      >
        {label}
        <span aria-hidden="true" className="text-base leading-none text-muted">×</span>
        <span className="sr-only">: remove</span>
      </Link>
    </li>
  );
}

/** Tech, or growth and sales: which list this is, one tap from the other. */
function GroupTabs({ tabs }: { tabs: GroupTab[] }) {
  return (
    <nav aria-label="Kind of role" className="mb-4 flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.group}
          href={tab.href}
          aria-current={tab.current ? "page" : undefined}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${
            tab.current ? "border-foreground bg-foreground text-background" : "border-foreground/40 bg-surface hover:border-foreground"
          }`}
        >
          {tab.label} <span className="font-normal tabular-nums">{tab.count}</span>
        </Link>
      ))}
    </nav>
  );
}

async function Results({ searchParams }: { searchParams: Promise<Raw> }) {
  const raw = openingAddress(await searchParams);
  await connection();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const allJobs = await getPublicJobs();
  // Descriptions are searched in the database (ids and scores come back, never text); if that fails the search still works on titles and fields.
  const descriptions = await fetchDescriptionScores(createPublicClient(), parseSearchQuery(allJobs, raw));
  const result = runSearch(allJobs, raw, today, descriptions);
  const { query } = result;
  const { page, start, end, keepLimit, next, previous } = resultWindow(raw, result.jobs.length);
  const shown = result.jobs.slice(start, end);
  const position = { page, limit: keepLimit };
  const selectedId = selectedJobId(raw);
  const selected = selectedId === null ? null : (earlyCareer(allJobs).find((job) => job.id === selectedId) ?? null);
  const filterForForm: Filters = result.addressFilters;
  const tabs = groupTabs(allJobs, raw, today, descriptions);
  const group = shownGroup(filterForForm);
  const kind = group === "tech" ? "tech " : group === "growth" ? "growth and sales " : "";
  // Shown when this list is empty and the other one isn't.
  const elsewhere = result.jobs.length === 0 ? tabs.find((tab) => !tab.current && tab.count > 0) : undefined;
  // What the filter form and its Reset link keep.
  const hidden: Record<string, string> = {};
  if (result.q) hidden.q = result.q;
  if (filterForForm.group) hidden.group = filterForForm.group;
  const hasTags = query.concepts.length > 0;

  return (
    <ProfileProvider>
      <div className="flex flex-col gap-5">
        <SearchBar q={result.q} keep={filterFields(raw)} />
        {hasTags && (
          <div>
            <p className="mb-2 text-sm text-muted">Searching for these words, with close spellings and other names for each. Remove one to widen the search.</p>
            <ul className="flex flex-wrap gap-2">
              {query.concepts.map((concept, at) => (
                <Tag
                  key={`${concept.text}-${at}`}
                  label={concept.text}
                  href={searchHref(raw, { q: queryWithout(query, concept) })}
                  dim={result.matchedBy[at] === 0}
                  note={
                    (result.matchedBy[at] === 0 ? "No role matches this word. " : "") +
                    (concept.also.length > 0 ? `Also looks for: ${concept.also.join(", ")}` : "")
                  }
                />
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_25rem]">
          <FilterRail filters={filterForForm} path="/search" thisYear={now.getUTCFullYear()} hidden={hidden} cities={citiesOf(earlyCareer(allJobs)).slice(0, 12)} sort={sortChoice(raw)} />

          <section aria-label="Results" className="min-w-0">
            <GroupTabs tabs={tabs} />
            <h2 id="search-results-heading" tabIndex={-1} className="mb-3 text-sm text-muted" aria-live="polite">
              <span className="numeral text-xl text-foreground">{result.jobs.length}</span> {kind}
              {result.jobs.length === 1 ? "role" : "roles"}
              {result.q ? <> for “{result.q}”</> : null}
            </h2>
            {shown.length === 0 ? (
              <div className="flex flex-col gap-4">
                <p className="rounded-2xl border border-dashed border-foreground/30 p-6 text-sm">
                  {result.suggestion && (
                    <span className="mb-2 block text-base">
                      Did you mean:{" "}
                      <Link href={searchHref(raw, { q: result.suggestion })} className="font-semibold underline underline-offset-4">
                        {result.suggestion}
                      </Link>
                      ?
                    </span>
                  )}
                  {elsewhere && (
                    <span className="mb-2 block text-base">
                      <Link href={elsewhere.href} className="font-semibold underline underline-offset-4">
                        See {elsewhere.count} {elsewhere.label.toLowerCase()} {elsewhere.count === 1 ? "role" : "roles"}
                      </Link>{" "}
                      for this search.
                    </span>
                  )}
                  No {kind}role matches{result.q ? <> “{result.q}”</> : null}. Remove a tag or a filter, or try fewer words, or another spelling. Visa sponsorship, way of working and deadline only match jobs that say so; the other filters keep jobs that state nothing on that point.
                </p>
                {result.closest.length > 0 && (
                  <SavedCountsProvider jobIds={result.closest.map((job) => job.id)}>
                    <h3 className="text-sm text-muted">Closest matches: these fit some of your words, not all of them.</h3>
                    <MyList key={searchHref(raw, {})} jobs={result.closest.map(toListJob)} openId={selected?.id}>
                      <ul className="flex flex-col gap-3">
                        {result.closest.map((job) => (
                          <MyListItem key={job.id} id={job.id}>
                            <JobCard job={job} today={today} href={searchHref(raw, { job: job.id })} selected={job.id === selectedId} />
                          </MyListItem>
                        ))}
                      </ul>
                    </MyList>
                  </SavedCountsProvider>
                )}
              </div>
            ) : (
              <SavedCountsProvider jobIds={shown.map((job) => job.id)}>
                {/* The address without the open job or "Show more": those are still the same list. */}
                <MyList key={searchHref(raw, { page })} jobs={shown.map(toListJob)} openId={selected?.id}>
                  <ul className="flex flex-col gap-3">
                    {shown.map((job, at) => (
                      <MyListItem
                        key={job.id}
                        id={job.id}
                        before={
                          at === Math.max(0, result.fullCount - start) && result.q ? (
                            <p className="mb-3 mt-2 text-sm text-muted">
                              Partial matches: these fit every word except a place, level or similar word.
                            </p>
                          ) : undefined
                        }
                      >
                        <JobCard job={job} today={today} href={searchHref(raw, { ...position, job: job.id })} selected={job.id === selectedId} />
                      </MyListItem>
                    ))}
                  </ul>
                </MyList>
                {(previous || next) && (
                  <nav aria-label="Search result pages" className="mt-5 flex flex-wrap justify-center gap-3">
                    {previous && (
                      <Link href={searchHref(raw, previous)} className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 bg-surface px-6 text-sm font-semibold hover:border-foreground">
                        Previous results
                      </Link>
                    )}
                    {next && (
                      <Link
                        href={searchHref(raw, { ...next, job: next.page === page ? selectedId : null })}
                        scroll={next.page !== page}
                        className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 bg-surface px-6 text-sm font-semibold hover:border-foreground"
                      >
                        {next.page === page ? "Show more" : "Next results"} ({result.jobs.length - end} left)
                      </Link>
                    )}
                  </nav>
                )}
              </SavedCountsProvider>
            )}
            <BigTechProgrammes />
          </section>

          {selected ? (
            <JobPanel job={selected} today={today} closeHref={searchHref(raw, position)} />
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
