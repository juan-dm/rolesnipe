// /companies: every company with an open early-career role, and how many it has.
// The way in to the company pages, for people and for search engines.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CompanyLogo } from "../_components/CompanyLogo";
import { listedCompanies } from "../../lib/public/company-list";
import { earlyCareer } from "../../lib/public/jobs";
import { getPublicJobs } from "../../lib/public/queries";

export const metadata: Metadata = {
  title: "Companies with early-career roles",
  description:
    "Companies with open internships, graduate and junior roles in the UK, Spain, Germany, France and the Netherlands, read from their own job boards.",
  alternates: { canonical: "/companies" },
};

async function Companies() {
  const companies = listedCompanies(earlyCareer(await getPublicJobs()));
  if (companies.length === 0) return <p>No open early-career roles right now.</p>;
  const roles = companies.reduce((sum, company) => sum + company.roles, 0);
  return (
    <>
      <p className="text-sm text-muted">
        {companies.length} {companies.length === 1 ? "company" : "companies"} with {roles} open {roles === 1 ? "role" : "roles"} for
        interns, graduates and juniors. Most roles first.
      </p>
      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {companies.map((company) => (
          <li key={company.slug} className="border-b border-rule">
            <Link href={`/companies/${company.slug}`} prefetch={false} className="group flex min-h-14 items-center gap-3 py-2">
              {/* The name is right beside it, so a screen reader needn't hear it twice. */}
              <span aria-hidden="true" className="inline-flex">
                <CompanyLogo name={company.name} slug={company.slug} size={36} />
              </span>
              <span className="min-w-0 flex-1 truncate font-medium group-hover:underline">{company.name}</span>
              <span className="shrink-0 text-sm text-muted">
                {company.roles} {company.roles === 1 ? "role" : "roles"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function CompaniesIndex() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="display text-3xl sm:text-5xl">
        Browse <span className="serif">companies</span>
      </h1>
      <Suspense fallback={<p className="text-sm text-muted">Loading companies…</p>}>
        <Companies />
      </Suspense>
    </main>
  );
}
