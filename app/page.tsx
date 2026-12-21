// Homepage ("/"): the question the site answers, a search bar, a real job card
// as proof, the live numbers and map, and plain links into the role × city and
// company pages (the pages Google should find). The shell is static; the part
// that reads jobs sits in <Suspense> and uses the cached getPublicJobs().
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CompanyLogo } from "./_components/CompanyLogo";
import { EuropeMap } from "./_components/EuropeMap";
import { HeroJobCard } from "./_components/HeroJobCard";
import { HomeMotion } from "./_components/HomeMotion";
import { RoleTable } from "./_components/RoleTable";
import { SearchBox } from "./_components/SearchBox";
import { WhatWeRead } from "./_components/WhatWeRead";
import { mapCities } from "../lib/public/europe";
import { formatCount, siteFigures } from "../lib/public/home";
import { pickHeroJob, topCompanies } from "../lib/public/hero";
import { citiesOf, earlyCareer } from "../lib/public/jobs";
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

async function HeroCard() {
  const hero = pickHeroJob(await getPublicJobs());
  return hero ? <HeroJobCard job={hero} /> : null;
}

// One stat tile: small label, big count-up numeral, dimmed unit. `tone` is a flat fill from the tokens.
function Stat({ label, value, unit, tone }: { label: string; value: number; unit: string; tone: string }) {
  return (
    <div className={`rounded-2xl p-5 ${tone}`}>
      <div className="text-sm opacity-80">{label}</div>
      <div className="mt-6 flex flex-wrap items-baseline gap-x-2">
        <span className="numeral text-4xl sm:text-6xl" data-count={value}>
          {formatCount(value)}
        </span>
        <span className="text-sm opacity-85">{unit}</span>
      </div>
    </div>
  );
}

async function Live() {
  const jobs = await getPublicJobs();
  const figures = siteFigures(jobs);
  const early = earlyCareer(jobs);
  const companies = topCompanies(jobs, 24);
  const topCity = mapCities(citiesOf(early))[0];
  return (
    <>
      <section aria-labelledby="where" className="mt-24 lg:mt-32">
        <div className="rounded-3xl border border-rule bg-surface p-5 shadow-[0_30px_70px_-45px_rgba(22,25,26,0.5)] sm:p-8 lg:p-10">
          <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div>
              <h2 id="where" className="display text-balance text-3xl sm:text-5xl">
                Open now, <span className="serif text-[1.12em]">across five countries</span>
              </h2>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
                <Stat label="Open roles" value={figures.open} unit="roles" tone="bg-forest text-on-forest" />
                <Stat label="Companies hiring" value={figures.companies} unit="firms" tone="bg-tag-mint text-tag-ink" />
                <Stat label="Countries" value={figures.countries} unit="of 5" tone="bg-[var(--sage)] text-tag-ink" />
                {topCity && <Stat label={`Biggest city: ${topCity.name}`} value={topCity.count} unit="roles" tone="bg-tag-peach text-tag-ink" />}
              </div>
              <p className="mt-6 max-w-sm text-sm text-muted">
                Counted from companies&apos; own job boards. Pick a city under the map to search it.
              </p>
            </div>
            <EuropeMap jobs={early} open={figures.open} />
          </div>
        </div>
      </section>
      <section aria-labelledby="roles" className="mt-24 lg:mt-32">
        <h2 id="roles" className="display mb-8 text-balance text-3xl sm:text-5xl">
          Pick a <span className="serif text-[1.12em]">role</span>
        </h2>
        <RoleTable jobs={jobs} heading="h3" />
      </section>
      {companies.length > 0 && (
        <section aria-labelledby="companies" className="mt-24 lg:mt-32">
          <h2 id="companies" className="display mb-8 text-balance text-3xl sm:text-5xl">
            Browse by <span className="serif text-[1.12em]">company</span>
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {companies.map((company) => (
              <li key={company.slug}>
                <Link
                  href={`/companies/${company.slug}`}
                  className="flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-rule bg-surface p-3 shadow-[0_14px_30px_-24px_rgba(22,25,26,0.5)] hover:border-foreground motion-safe:transition-transform motion-safe:duration-200 hover:-translate-y-0.5"
                >
                  <span aria-hidden="true">
                    <CompanyLogo name={company.name} slug={company.slug} size={40} />
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 break-words text-sm font-semibold leading-tight">{company.name}</span>
                    <span className="block text-xs text-muted">
                      {company.count} {company.count === 1 ? "role" : "roles"}
                    </span>
                  </span>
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
        <WhatWeRead />
        <section aria-labelledby="signin" className="mt-24 rounded-3xl bg-forest px-6 py-14 text-center text-on-forest sm:px-12 sm:py-16 lg:mt-32">
          <h2 id="signin" className="display mx-auto max-w-2xl text-balance text-3xl sm:text-5xl">
            Sign in to see which ones <span className="serif text-[1.12em]">you can apply to</span>
          </h2>
          <Link href="/signin" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-on-forest px-7 font-semibold text-forest hover:opacity-90">
            Sign in with Google
          </Link>
          <p className="mt-4 text-sm opacity-80">Free to use.</p>
        </section>
      </main>
    </HomeMotion>
  );
}
