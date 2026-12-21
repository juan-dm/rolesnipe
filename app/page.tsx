// Homepage ("/"): the question the site answers, a search bar, a real job card
// as proof, the live numbers and map, and plain links into the role × city and
// company pages (the pages Google should find). The shell is static; the part
// that reads jobs sits in <Suspense> and uses the cached getPublicJobs().
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EuropeMap } from "./_components/EuropeMap";
import { HeroJobCard } from "./_components/HeroJobCard";
import { HomeMotion } from "./_components/HomeMotion";
import { RoleTable } from "./_components/RoleTable";
import { SearchBox } from "./_components/SearchBox";
import { formatCount, siteFigures } from "../lib/public/home";
import { pickHeroJob, topCompanies } from "../lib/public/hero";
import { earlyCareer } from "../lib/public/jobs";
import { getPublicJobs } from "../lib/public/queries";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Plain links into the search page's filters (its URL contract: level, visa, lang).
const CHIPS = [
  { label: "Internship", href: "/search?level=intern" },
  { label: "Graduate", href: "/search?level=graduate" },
  { label: "Junior", href: "/search?level=junior" },
  { label: "Visa sponsored", href: "/search?visa=1" },
  { label: "English only", href: "/search?lang=en" },
];

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div className="border-l-4 border-accent pl-3">
      <div className="numeral text-5xl" data-count={value}>
        {formatCount(value)}
      </div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}

async function HeroCard() {
  const hero = pickHeroJob(await getPublicJobs());
  return hero ? <HeroJobCard job={hero} /> : null;
}

async function Live() {
  const jobs = await getPublicJobs();
  const figures = siteFigures(jobs);
  const early = earlyCareer(jobs);
  const companies = topCompanies(jobs, 24);
  return (
    <>
      <section aria-labelledby="where" className="mt-14 grid items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <h2 id="where" className="display text-3xl sm:text-4xl">
            Open now, <span className="serif text-[1.12em]">across five countries</span>
          </h2>
          <div className="mt-8 flex flex-wrap gap-x-10 gap-y-6">
            <Figure value={figures.open} label="open internships, graduate and junior roles" />
            <Figure value={figures.companies} label="companies hiring them" />
            <Figure value={figures.countries} label="countries" />
          </div>
        </div>
        <EuropeMap jobs={early} />
      </section>
      <section aria-labelledby="roles" className="mt-16">
        <h2 id="roles" className="mb-3 text-lg font-semibold">
          Pick a role
        </h2>
        <RoleTable jobs={jobs} />
      </section>
      {companies.length > 0 && (
        <section aria-labelledby="companies" className="mt-16">
          <h2 id="companies" className="mb-3 text-lg font-semibold">
            Browse by company
          </h2>
          <ul className="flex flex-wrap gap-2">
            {companies.map((company) => (
              <li key={company.slug}>
                <Link
                  href={`/companies/${company.slug}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-rule bg-surface px-4 text-sm hover:border-foreground"
                >
                  {company.name} <span className="font-semibold tabular-nums">{company.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Home() {
  return (
    <HomeMotion>
      <main>
        <div className="home-hero text-center">
          <h1 className="display mx-auto max-w-4xl text-balance text-4xl sm:text-6xl lg:text-7xl">
            Which early-career tech jobs can you <span className="serif text-[1.12em]">actually</span> apply to?
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted">
            Internships, graduate schemes and junior roles in the UK, Spain, Germany, France and the Netherlands, with the
            graduation year, languages, visa rules and deadline read from each posting.
          </p>
          <div className="mt-8">
            <SearchBox />
          </div>
          <ul className="mt-4 flex flex-wrap justify-center gap-2" aria-label="Quick filters">
            {CHIPS.map((chip) => (
              <li key={chip.href}>
                <Link href={chip.href} className="inline-flex min-h-11 items-center rounded-full border border-rule bg-surface px-4 text-sm hover:border-foreground">
                  {chip.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 text-left">
            <Suspense fallback={<div className="h-[23rem]" aria-hidden="true" />}>
              <HeroCard />
            </Suspense>
          </div>
        </div>
        <Suspense fallback={<div className="mt-14 h-[40rem]" aria-hidden="true" />}>
          <Live />
        </Suspense>
      </main>
    </HomeMotion>
  );
}
