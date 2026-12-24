// /companies/<slug>: one company's early-career roles, with the same numbers
// and filters as a role × city page.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JobsView } from "../../_components/JobsView";
import { FollowButton } from "../../_components/FollowButton";
import { CompanyLogo } from "../../_components/CompanyLogo";
import { CompanyStats } from "../../_components/CompanyStats";
import { FOLLOWS_ON } from "../../../lib/account/follows";
import { earlyCareer, safeHttpUrl, statsOf } from "../../../lib/public/jobs";
import { companyPageText } from "../../../lib/public/page-text";
import { getCompany, getPublicJobs } from "../../../lib/public/queries";
import { companyPreview, shareMetadata } from "../../../lib/public/share-image";
import { companyParams } from "../../../lib/public/static-params";

export async function generateStaticParams() {
  return companyParams();
}

export async function generateMetadata({ params }: PageProps<"/companies/[slug]">): Promise<Metadata> {
  const company = await getCompany((await params).slug);
  if (!company) return { title: "Not found" };
  const jobs = earlyCareer(await getPublicJobs()).filter((job) => job.company_id === company.id);
  return {
    ...companyPageText(company.name, jobs),
    ...shareMetadata(companyPreview(company)),
    alternates: { canonical: `/companies/${company.slug}` },
  };
}

export default async function CompanyPage({ params, searchParams }: PageProps<"/companies/[slug]">) {
  const company = await getCompany((await params).slug);
  if (!company) notFound();
  const companyJobs = (await getPublicJobs()).filter((job) => job.company_id === company.id);
  const jobs = earlyCareer(companyJobs);
  const otherRoles = companyJobs.length - jobs.length;
  // Same rule as proxy.ts: a company in our list always has a page (200). Only the sitemap skips the empty ones.
  const website = safeHttpUrl(company.website);

  return (
    <main className="flex flex-col gap-6">
      <header className="flex items-center gap-4">
        <CompanyLogo name={company.name} slug={company.slug} size={64} />
        <div>
          <h1 className="display text-3xl sm:text-5xl">
            <span className="serif font-normal">Early careers at</span> {company.name}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {company.category ? `${company.category.replaceAll("_", " ")} · ` : ""}
            Offices in {company.countries.join(", ")}
            {website && (
              <>
                {" · "}
                <a href={website} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
                  Company website
                </a>
              </>
            )}
          </p>
          {FOLLOWS_ON && (
            <div className="mt-3 min-h-11 sm:min-h-9">
              <FollowButton company={{ id: company.id, name: company.name, slug: company.slug }} />
            </div>
          )}
        </div>
      </header>
      {jobs.length === 0 ? (
        <div>
          <p>No open early-career roles right now.</p>
          {otherRoles > 0 && (
            <p className="mt-1 text-sm text-muted">
              {`It has ${otherRoles} other open ${otherRoles === 1 ? "role" : "roles"} that ${otherRoles === 1 ? "isn't" : "aren't"} an internship, graduate or junior role.`}
            </p>
          )}
        </div>
      ) : (
        <>
          <CompanyStats jobs={jobs} stats={statsOf(jobs)} />
          <Suspense fallback={<p className="text-sm text-muted">Loading jobs…</p>}>
            <JobsView jobs={jobs} searchParams={searchParams} path={`/companies/${company.slug}`} showCompany={false} />
          </Suspense>
        </>
      )}
    </main>
  );
}
