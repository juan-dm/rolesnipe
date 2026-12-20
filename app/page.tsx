// Homepage ("/"): the question the site answers, the live numbers, and the way
// in to the role pages. Numbers come from the same jobs as every list.
import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeMotion } from "./_components/HomeMotion";
import { RoleTable } from "./_components/RoleTable";
import { formatCount, siteFigures } from "../lib/public/home";
import { getPublicJobs } from "../lib/public/queries";

export const metadata: Metadata = { alternates: { canonical: "/" } };

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <div className="border-l-4 border-foreground pl-3">
      <div className="numeral text-5xl sm:text-6xl" data-count={value}>
        {formatCount(value)}
      </div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}

async function Live() {
  const jobs = await getPublicJobs();
  const figures = siteFigures(jobs);
  return (
    <>
      <div className="mt-8 flex flex-wrap gap-x-12 gap-y-6">
        <Figure value={figures.open} label="open internships, graduate and junior roles" />
        <Figure value={figures.companies} label="companies hiring them" />
        <Figure value={figures.countries} label="countries" />
      </div>
      <h2 className="mt-12 mb-3 text-lg font-semibold">Pick a role</h2>
      <RoleTable jobs={jobs} />
    </>
  );
}

export default function Home() {
  return (
    <HomeMotion>
      <main>
        <h1 className="display max-w-3xl text-4xl sm:text-6xl">Which early-career tech jobs can you actually apply to?</h1>
        <p className="mt-4 max-w-xl text-lg text-muted">
          Every internship, graduate scheme and junior role in the UK, Spain, Germany, France and the Netherlands, with the
          graduation year, languages, visa rules and deadline already read from the posting.
        </p>
        <Suspense fallback={<div className="mt-8 h-72" aria-hidden="true" />}>
          <Live />
        </Suspense>
      </main>
    </HomeMotion>
  );
}
