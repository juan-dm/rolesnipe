// /jobs/<role>: one role, with every city that has jobs in it.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { citiesOf, earlyCareer, ROLES, roleBySlug, type Role } from "../../../lib/public/jobs";
import { rolePageText } from "../../../lib/public/page-text";
import { getPublicJobs } from "../../../lib/public/queries";
import { rolePreview, shareMetadata } from "../../../lib/public/share-image";

// The six roles are fixed, so every role page is known at build time.
export function generateStaticParams() {
  return ROLES.map((role) => ({ role: role.slug }));
}

async function roleJobs(role: Role) {
  return earlyCareer(await getPublicJobs()).filter((job) => job.role_family === role.family);
}

export async function generateMetadata({ params }: PageProps<"/jobs/[role]">): Promise<Metadata> {
  const role = roleBySlug((await params).role);
  if (!role) return { title: "Not found" };
  return {
    ...rolePageText(role, await roleJobs(role)),
    ...shareMetadata(rolePreview(role)),
    alternates: { canonical: `/jobs/${role.slug}` },
  };
}

export default async function RolePage({ params }: PageProps<"/jobs/[role]">) {
  const role = roleBySlug((await params).role);
  if (!role) notFound();
  const jobs = await roleJobs(role);
  const cities = citiesOf(jobs);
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
            <li aria-current="page">{role.label}</li>
          </ol>
        </nav>
        <h1 className="display mt-2 text-3xl sm:text-5xl">
          <span className="serif">{role.label}</span>: internships, graduate and junior roles
        </h1>
        <p className="mt-3 text-muted">
          <span className="numeral text-xl text-foreground">{jobs.length}</span> open roles. Pick a city.
        </p>
      </header>
      <ul className="flex flex-wrap gap-2">
        {cities.map((city) => (
          <li key={city.slug}>
            <Link
              href={`/jobs/${role.slug}/${city.slug}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-rule bg-surface px-4 text-sm hover:border-foreground"
            >
              {city.name} <span className="text-muted">{city.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
