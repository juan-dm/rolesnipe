"use client";
// Browser part of "New for you this week". Reads the signed-in user's own
// profile (row level security: only theirs) and shows this week's new jobs
// that fit it. The profile is used here in the browser only: it is not sent to
// our server or to any AI. Signed out: shows nothing (SavedView asks to sign in).
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FIRST_SHOWN, matchProfile, profileIsEmpty, NEW_DAYS } from "../../lib/account/new-for-you";
import { EMPTY_PROFILE, type Profile } from "../../lib/account/profile";
import type { PublicJob } from "../../lib/public/jobs";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "../_components/AuthProvider";
import { JOB_GRID, JobRow } from "../_components/JobRow";
import { SavedCountsProvider } from "../_components/SavedCounts";

export function NewForYou({ jobs }: { jobs: PublicJob[] }) {
  const { user, loading, savedIds, savedFailed } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const savedBefore = useRef<Set<number> | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    // A different user (or none): forget the last profile before loading this one.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfile(null);
    setFailed(false);
    if (!userId) return;
    let ignore = false; // set when the user changes before the answer arrives
    getBrowserClient()
      .from("profiles")
      .select("grad_year, languages, countries, role_families")
      .eq("user_id", userId)
      .maybeSingle()
      .then(
        ({ data, error }) => {
          if (ignore) return;
          if (error) setFailed(true);
          else setProfile((data as Profile | null) ?? EMPTY_PROFILE);
        },
        // The request itself failed (offline, say), not just the query.
        () => {
          if (!ignore) setFailed(true);
        },
      );
    return () => {
      ignore = true;
    };
  }, [userId]);

  const matches = useMemo(
    () => (profile ? matchProfile(jobs, profile, new Date().toISOString().slice(0, 10)) : []),
    [jobs, profile],
  );

  // Saving a job here takes its row, and the button that had the focus, off this list:
  // say where the job went and keep the focus nearby.
  useEffect(() => {
    const before = savedBefore.current;
    savedBefore.current = savedIds;
    if (!before || !savedIds) return;
    const moved = jobs.find((job) => savedIds.has(job.id) && !before.has(job.id));
    if (!moved) return;
    setNotice(`Saved “${moved.title}”. It is in your saved jobs above.`);
    heading.current?.focus({ preventScroll: true });
  }, [savedIds, jobs]);

  const fresh = matches.filter((job) => !savedIds?.has(job.id));
  const shown = showAll ? fresh : fresh.slice(0, FIRST_SHOWN);
  const today = new Date().toISOString().slice(0, 10);
  if (loading || !user) return null;
  return (
    <section aria-label="New for you this week" className="flex flex-col gap-3">
      <h2 ref={heading} tabIndex={-1} className="text-xl font-bold">New for you this week</h2>
      <p role="status" className={notice ? "text-sm" : "sr-only"}>{notice}</p>
      {failed || (savedIds === null && savedFailed) ? (
        <p className="text-sm">Couldn&apos;t load this list. Reload the page to try again.</p>
      ) : profile === null || savedIds === null ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            {profileIsEmpty(profile) ? (
              <>
                Roles first seen in the last {NEW_DAYS} days.{" "}
                <Link href="/account" className="underline">
                  Fill in your profile
                </Link>{" "}
                to see only the ones you can apply to.
              </>
            ) : (
              <>
                Roles first seen in the last {NEW_DAYS} days that fit{" "}
                <Link href="/account" className="underline">
                  your profile
                </Link>
                : {fresh.length}.
              </>
            )}
          </p>
          {fresh.length === 0 ? (
            <p className="border border-dashed border-foreground/30 p-4 text-sm">
              {matches.length > 0 ? "You have saved every new role that fits." : "Nothing new fits your profile this week."}
            </p>
          ) : (
            <SavedCountsProvider jobIds={shown.map((job) => job.id)}>
              <div className={`hidden gap-x-4 border-y border-foreground py-1.5 text-xs font-semibold md:grid ${JOB_GRID}`} aria-hidden="true">
                <span>Role</span>
                <span>Graduating</span>
                <span>Languages</span>
                <span>Visa</span>
                <span>Apply by</span>
                <span />
              </div>
              {shown.map((job) => (
                <JobRow key={job.id} job={job} today={today} />
              ))}
              {fresh.length > FIRST_SHOWN && (
                <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="min-h-11 self-start text-sm font-semibold underline underline-offset-4">
                  {showAll ? `Show only ${FIRST_SHOWN}` : `Show all ${fresh.length}`}
                </button>
              )}
            </SavedCountsProvider>
          )}
        </>
      )}
    </section>
  );
}
