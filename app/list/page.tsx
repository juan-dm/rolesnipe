// /list: a shareable filtered list. Everything is in the address:
// /list?role=data&city=london&year=2027&lang=en. No table, no owner, no user
// data. The page shell is built ahead of time; the list is rendered when
// asked (it reads the address), under <Suspense>, like the role × city pages.
// Not for search engines and not in the sitemap.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { JobsView } from "../_components/JobsView";
import { citiesOf, earlyCareer, inCity, roleBySlug } from "../../lib/public/jobs";
import { getPublicJobs } from "../../lib/public/queries";

export const metadata: Metadata = { title: "Shared list", robots: { index: false, follow: false } };

function first(value: string | string[] | undefined): string | undefined {
  return (Array.isArray(value) ? value[0] : value) || undefined;
}

async function List({ searchParams }: { searchParams: PageProps<"/list">["searchParams"] }) {
  const query = await searchParams;
  const role = roleBySlug(first(query.role) ?? "");
  const citySlug = first(query.city);
  let jobs = earlyCareer(await getPublicJobs());
  if (role) jobs = jobs.filter((job) => job.role_family === role.family);
  if (citySlug) jobs = inCity(jobs, citySlug);
  const cityName = citySlug ? (citiesOf(jobs).find((city) => city.slug === citySlug)?.name ?? citySlug) : null;
  // The filter form reloads this page, so it must keep the role and city.
  const hidden: Record<string, string> = {};
  if (role) hidden.role = role.slug;
  if (citySlug) hidden.city = citySlug;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        {role ? role.label : "Early-career tech"} roles{cityName ? ` in ${cityName}` : ""}
      </h1>
      <p className="-mt-3 text-sm opacity-70">A list someone shared with you. The filters below are the ones they chose; change them as you like.</p>
      <JobsView jobs={jobs} searchParams={searchParams} path="/list" hidden={hidden} hide={["role", "city"]} />
    </>
  );
}

export default function ListPage({ searchParams }: PageProps<"/list">) {
  return (
    <main className="flex flex-col gap-6">
      <Suspense fallback={<p className="list-pending text-sm opacity-70">Loading list…</p>}>
        <List searchParams={searchParams} />
      </Suspense>
      <p className="border-t border-foreground/15 pt-4 text-center text-sm">
        Made with{" "}
        <Link href="/" className="font-medium underline">
          RoleSnipe
        </Link>
      </p>
    </main>
  );
}
