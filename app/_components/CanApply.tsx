"use client";
// The "can I apply?" check for one job, shown for signed-in users with a
// profile. The maths is in lib/public/eligibility.ts; this only draws it.
// Always a glyph plus words (✓ ✗ ?), never colour alone.
import Link from "next/link";
import { checkEligibility, MARK_GLYPH, type Mark } from "../../lib/public/eligibility";
import type { PublicJob } from "../../lib/public/jobs";
import { useProfile } from "./ProfileProvider";

export type EligibilityFields = Pick<PublicJob, "grad_year_min" | "grad_year_max" | "languages_required" | "countries" | "visa_sponsorship">;

const SHORT: Record<Mark, string> = { yes: "Can apply", no: "Can't apply", unknown: "Unclear" };
const TONE: Record<Mark, string> = {
  yes: "border-foreground/40 bg-surface",
  no: "border-accent-ink/60 bg-accent-soft",
  unknown: "border-rule bg-surface text-muted",
};

/** Cards: a small chip, or nothing when there is no profile. Panel: the full checklist, or a sign-in hint. */
export function CanApply({ job, variant }: { job: EligibilityFields; variant: "card" | "panel" }) {
  const state = useProfile();

  if (state.status !== "ready") {
    if (variant === "card" || state.status === "loading") return variant === "panel" ? <div className="min-h-16" aria-hidden="true" /> : null;
    if (state.status === "failed") return <p className="text-sm text-muted">Couldn&apos;t load your profile. Reload the page to see if you can apply.</p>;
    return (
      <p className="rounded-lg border border-dashed border-foreground/30 p-3 text-sm">
        <Link href={state.status === "signed-out" ? "/signin" : "/account"} className="font-medium underline">
          {state.status === "signed-out" ? "Sign in and fill your profile" : "Fill in your profile"}
        </Link>{" "}
        to see if you can apply.
      </p>
    );
  }

  const verdict = checkEligibility(state.profile, job as PublicJob);
  if (variant === "card") {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${TONE[verdict.overall]}`}>
        <span aria-hidden="true">{MARK_GLYPH[verdict.overall]}</span>
        <span aria-hidden="true">{SHORT[verdict.overall]}</span>
        <span className="sr-only">{verdict.summary}</span>
      </span>
    );
  }

  return (
    <section aria-label="Can you apply?" className={`rounded-xl border p-4 ${TONE[verdict.overall]}`}>
      <p className="flex items-center gap-2 text-base font-semibold">
        <span aria-hidden="true" className="text-xl">{MARK_GLYPH[verdict.overall]}</span>
        {verdict.summary}
      </p>
      <ul className="mt-2 flex flex-col gap-1.5 text-sm">
        {verdict.criteria.map((item) => (
          <li key={item.key} className="flex gap-2">
            <span aria-hidden="true" className="w-4 shrink-0 text-center font-semibold">{MARK_GLYPH[item.mark]}</span>
            <span>
              <span className="sr-only">{item.mark === "yes" ? "Yes. " : item.mark === "no" ? "No. " : "Unclear. "}</span>
              <span className="font-medium">{item.label}:</span> {item.text}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">Based on your profile and the details available for this job. Check the posting itself.</p>
    </section>
  );
}
