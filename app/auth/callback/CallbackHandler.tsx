"use client";
// Finishes sign-in. The Supabase browser client sees ?code=… in the address and
// swaps it for a session (the PKCE exchange); AuthProvider waits for that. Then:
//   - a plain sign-in goes to the page it came from;
//   - a sign-in from the sign-up panel first saves the job that was waiting and,
//     if the profile is empty, asks three questions (ProfileStep).
// We only ever go to a path on our own site (lib/safe-redirect.ts). The waiting
// job and page stay in sessionStorage until we leave, so a reload can't lose them.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isNewAccount } from "../../../lib/account/heard-from";
import { profileIsEmpty } from "../../../lib/account/new-for-you";
import { PENDING_SAVE_KEY, readPendingSave, type PendingSave } from "../../../lib/account/pending-save";
import type { Profile } from "../../../lib/account/profile";
import { SIGNUP_DONE } from "../../../lib/analytics";
import { NEXT_KEY, safeNextPath } from "../../../lib/safe-redirect";
import { getBrowserClient } from "../../../lib/supabase-browser";
import { useAuth } from "../../_components/AuthProvider";
import { GoogleButton } from "../../_components/GoogleButton";
import { useSignup } from "../../_components/SignupProvider";
import { ProfileStep } from "./ProfileStep";

type Waiting = { next: string; job: PendingSave | null };

function readWaiting(): Waiting {
  const fromAddress = new URLSearchParams(window.location.search).get("next");
  return {
    next: safeNextPath(fromAddress ?? sessionStorage.getItem(NEXT_KEY)),
    job: readPendingSave(sessionStorage.getItem(PENDING_SAVE_KEY)),
  };
}

function forgetWaiting() {
  sessionStorage.removeItem(NEXT_KEY);
  sessionStorage.removeItem(PENDING_SAVE_KEY);
}

export function CallbackHandler() {
  const router = useRouter();
  const { user, loading, savedIds, savedFailed, saveJob } = useAuth();
  const { land } = useSignup();
  const [failed, setFailed] = useState<Waiting | null>(null);
  const [step, setStep] = useState<(Waiting & { job: PendingSave; hasRow: boolean }) | null>(null);
  const started = useRef<Waiting | null>(null);
  const left = useRef(false);
  const firstSave = useRef(false);
  const userId = user?.id ?? null;
  // Save only once the saved list has been read: a read that ends after the save would hide it again.
  const listKnown = savedIds !== null || savedFailed;

  function leave({ next, job }: Waiting, saved: boolean) {
    if (left.current) return; // they already went somewhere else: don't pull them back
    forgetWaiting();
    if (job) land({ jobId: job.id, saved, first: saved && firstSave.current });
    router.replace(next);
  }

  useEffect(() => {
    if (loading) return;
    if (started.current) {
      if (!userId) router.replace(started.current.next); // signed out during the questions
      return;
    }
    const waiting = readWaiting();
    const { job } = waiting;
    if (!userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(waiting);
      return;
    }
    if (job && !listKnown) return;
    started.current = waiting;
    if (user && isNewAccount(user)) document.dispatchEvent(new Event(SIGNUP_DONE)); // counted in instrumentation-client.ts
    if (!job) return leave(waiting, false);
    firstSave.current = savedIds?.size === 0;

    async function finish(job: PendingSave, userId: string) {
      const [error, profile] = await Promise.all([
        savedIds?.has(job.id) ? null : saveJob(job),
        // Row level security limits this to the signed-in user's own row.
        getBrowserClient().from("profiles").select("grad_year, languages, countries, role_families").eq("user_id", userId).maybeSingle(),
      ]);
      // Unsaved: go back and say so. Unreadable profile: we can't tell if it is empty, so don't ask.
      const empty = !profile.error && (!profile.data || profileIsEmpty(profile.data as Profile));
      if (error || !empty) return leave(waiting, !error);
      setStep({ ...waiting, job, hasRow: profile.data !== null });
    }
    void finish(job, userId);
    // Runs once per sign-in (`started`), when everything it reads is there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, userId, listKnown]);

  // Left through the header instead of a button: nothing waits any more, and the
  // questions are over. Next keeps this page hidden, so the browser's Back runs this
  // again: go on to the job, because the profile may have been filled in meanwhile.
  useEffect(() => {
    if (left.current && started.current) router.replace(started.current.next);
    return () => {
      if (!started.current) return;
      forgetWaiting();
      left.current = true;
    };
  }, [router]);

  if (step && userId) {
    return <ProfileStep userId={userId} hasRow={step.hasRow} job={step.job} onDone={() => leave(step, true)} />;
  }
  if (failed && !userId) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-5 sm:py-8">
        <h1 className="display text-balance text-3xl sm:text-4xl">Sign-in didn&apos;t finish</h1>
        <p className="text-sm text-muted">
          {failed.job ? <>“{failed.job.title}” isn&apos;t saved yet. Try again and it will be.</> : "Nothing was changed. You can try again."}
        </p>
        <GoogleButton next={failed.next} job={failed.job} />
        <Link href={failed.next} onClick={forgetWaiting} className="inline-flex min-h-11 items-center self-start text-sm font-semibold underline underline-offset-4">
          {failed.job ? "Back to the role" : "Back to where you were"}
        </Link>
      </div>
    );
  }
  return (
    <p role="status" className="text-sm text-muted">
      Signing you in…
    </p>
  );
}
