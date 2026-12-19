"use client";
// Browser part of "New for you this week". Reads the signed-in user's own
// profile (row level security: only theirs) and shows this week's new jobs
// that fit it. The profile is used here in the browser only: it is not sent to
// our server or to any AI. Signed out: shows nothing (SavedView asks to sign in).
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { matchProfile, profileIsEmpty, NEW_DAYS } from "../../lib/account/new-for-you";
import { EMPTY_PROFILE, type Profile } from "../../lib/account/profile";
import type { PublicJob } from "../../lib/public/jobs";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "../_components/AuthProvider";
import { JobCard } from "../_components/JobCard";

const MAX_SHOWN = 30;

export function NewForYou({ jobs }: { jobs: PublicJob[] }) {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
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

  if (loading || !user) return null;
  return (
    <section aria-label="New for you this week" className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">New for you this week</h2>
      {failed ? (
        <p className="text-sm">Couldn&apos;t load your profile. Reload the page to try again.</p>
      ) : profile === null ? (
        <p className="text-sm opacity-70">Loading…</p>
      ) : (
        <>
          <p className="text-sm opacity-70">
            {profileIsEmpty(profile) ? (
              <>
                Showing every role first seen in the last {NEW_DAYS} days.{" "}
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
                : {matches.length}.
              </>
            )}
          </p>
          {matches.length === 0 ? (
            <p className="rounded-lg border border-dashed border-foreground/30 p-4 text-sm">Nothing new fits your profile this week.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {matches.slice(0, MAX_SHOWN).map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
              {matches.length > MAX_SHOWN && <p className="text-sm opacity-70">Showing the newest {MAX_SHOWN}.</p>}
            </div>
          )}
        </>
      )}
    </section>
  );
}
