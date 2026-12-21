// /jobs: every role with its biggest cities.
import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleTable } from "../_components/RoleTable";
import { getPublicJobs } from "../../lib/public/queries";

async function Roles() {
  return <RoleTable jobs={await getPublicJobs()} />;
}

export const metadata: Metadata = { title: "Browse early-career roles", alternates: { canonical: "/jobs" } };

export default function JobsIndex() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="display text-3xl sm:text-5xl">
        Browse <span className="serif">roles</span>
      </h1>
      <Suspense fallback={<p className="text-sm opacity-70">Loading roles…</p>}>
        <Roles />
      </Suspense>
    </main>
  );
}
