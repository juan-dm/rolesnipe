// /jobs/<role>/<city>, for example /jobs/software-engineering/london: the
// role × city page. The header and the numbers are built ahead of time; the
// "can I apply?" filters (in the address, as ?level=…&year=…&lang=…) and the
// filtered list are rendered when asked, under <Suspense>.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JobsView } from "../../../_components/JobsView";
import { StatsPanel } from "../../../_components/StatsPanel";
import { citiesOf, earlyCareer, inCity, roleBySlug, statsOf } from "../../../../lib/public/jobs";
import { rolePageText } from "../../../../lib/public/page-text";
import { getPublicJobs } from "../../../../lib/public/queries";
import { rolePreview, shareMetadata } from "../../../../lib/public/share-image";
import { roleCityParams } from "../../../../lib/public/static-params";

export async function generateStaticParams() {
  return roleCityParams();
}

/** This page's jobs and names, or null when the role or the city doesn't exist. */
async function load(roleSlug: string, citySlug: string) {
  const role = roleBySlug(roleSlug);
  if (!role) return null;
  const jobs = inCity(
    earlyCareer(await getPublicJobs()).filter((job) => job.role_family === role.family),
    citySlug,
  );
  const city = citiesOf(jobs).find((candidate) => candidate.slug === citySlug);
  return city ? { role, city, jobs } : null;
}

export async function generateMetadata({ params }: PageProps<"/jobs/[role]/[city]">): Promise<Metadata> {
  const { role, city } = await params;
  const page = await load(role, city);
  if (!page) return { title: "Not found" };
  return {
    ...rolePageText(page.role, page.jobs, page.city.name),
    ...shareMetadata(rolePreview(page.role, page.city.name)),
    // Filtered lists (?level=…) point at this clean address.
    alternates: { canonical: `/jobs/${page.role.slug}/${page.city.slug}` },
  };
}

export default async function RoleCityPage({ params, searchParams }: PageProps<"/jobs/[role]/[city]">) {
  const { role: roleSlug, city: citySlug } = await params;
  const page = await load(roleSlug, citySlug);
  if (!page) notFound();
  const { role, city, jobs } = page;

  return (
    <main className="flex flex-col gap-6">
      <header>
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li>
              <Link href="/jobs" className="inline-block py-1.5 text-foreground underline decoration-rule hover:decoration-foreground">
                Roles
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={`/jobs/${role.slug}`} className="inline-block py-1.5 text-foreground underline decoration-rule hover:decoration-foreground">
                {role.label}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{city.name}</li>
          </ol>
        </nav>
        <h1 className="display mt-2 text-3xl sm:text-5xl">
          <span className="serif">{role.label}</span>: internships, graduate and junior roles in <span className="serif">{city.name}</span>
        </h1>
      </header>
      <StatsPanel stats={statsOf(jobs)} />
      <Suspense fallback={<p className="text-sm text-muted">Loading jobs…</p>}>
        <JobsView jobs={jobs} searchParams={searchParams} path={`/jobs/${role.slug}/${city.slug}`} share={{ role: role.slug, city: city.slug }} hide={["role", "city"]} />
      </Suspense>
    </main>
  );
}
