"use client";
// The Save / Saved button on a job card. JobCard stays a server component
// (static pages); this small client part fills in after load. Signed out it
// links to sign-in. Saving stores a snapshot in `saved_jobs` (see AuthProvider).
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { safeNextPath } from "../../lib/safe-redirect";
import { safeHttpUrl, type PublicJob } from "../../lib/public/jobs";
import { useAuth } from "./AuthProvider";

function SignInLink({ returnTo }: { returnTo: string }) {
  const query = new URLSearchParams({ next: safeNextPath(returnTo) });
  return (
    <Link href={`/signin?${query}`} aria-label="Sign in to save this job" className="inline-flex min-h-11 min-w-14 items-center justify-center rounded-full border border-rule px-3 text-xs font-medium text-muted hover:border-foreground hover:text-foreground sm:min-h-8">
      Save
    </Link>
  );
}

function SignInFromCurrentPage() {
  const path = usePathname();
  const query = useSearchParams().toString();
  return <SignInLink returnTo={query ? `${path}?${query}` : path} />;
}

export function SaveButton({ job, returnTo }: { job: Pick<PublicJob, "id" | "title" | "company_name" | "url">; returnTo?: string }) {
  const { user, loading, savedIds, saveJob, unsaveJob } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading || !safeHttpUrl(job.url)) return null;
  if (!user) {
    return returnTo ? <SignInLink returnTo={returnTo} /> : (
      <Suspense fallback={null}><SignInFromCurrentPage /></Suspense>
    );
  }
  if (savedIds === null) return null;
  const saved = savedIds.has(job.id);

  async function toggle() {
    setBusy(true);
    setError(await (saved ? unsaveJob(job.id) : saveJob(job)));
    setBusy(false);
  }

  return (
    <span className="flex flex-col items-start gap-0.5">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy}
        aria-pressed={saved}
        className={`inline-flex min-h-11 min-w-14 items-center justify-center rounded-full border px-3 text-xs font-medium disabled:opacity-50 sm:min-h-8 ${saved ? "marker border-transparent" : "border-foreground/40 hover:bg-foreground/5"}`}
      >
        {saved ? "Saved" : "Save"}
      </button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </span>
  );
}
