"use client";
// Keeps "who is signed in" and "which jobs they saved" in one place for the
// whole site. It runs only in the browser (the session lives in browser
// storage), so the static pages are built without it and it fills in after
// load. Used by AuthHeader, SaveButton and the account pages.
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { forgetSignedIn, identifySignedIn, stopAnalytics } from "../../lib/analytics";
import { analyticsAllowed } from "../../lib/analytics-consent";
import { safeHttpUrl } from "../../lib/public/jobs";
import { getBrowserClient } from "../../lib/supabase-browser";

export type SaveableJob = { id: number; title: string; company_name: string; url: string };

type AuthState = {
  user: User | null;
  /** True until the browser has told us whether someone is signed in. */
  loading: boolean;
  /** job_ids the user saved, or null while not signed in / not loaded yet. */
  savedIds: Set<number> | null;
  /** Saves a job (a snapshot of its title, company and link). Returns an error message or null. */
  saveJob: (job: SaveableJob) => Promise<string | null>;
  unsaveJob: (jobId: number) => Promise<string | null>;
  /** Re-reads the saved ids (after the /saved page changes rows). */
  reloadSaved: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<Set<number> | null>(null);

  useEffect(() => {
    const db = getBrowserClient();
    // The first call also finishes a Google sign-in that is in the address (?code=…).
    db.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data } = db.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") forgetSignedIn();
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id ?? null;
  const allowAnalytics = analyticsAllowed(user);

  // The id already sent in this page load, so React's double-run in dev (and a
  // token refresh) can't send it twice.
  const identifiedId = useRef<string | null>(null);
  useEffect(() => {
    // Analytics: the user id only, once per page load (see lib/analytics.ts).
    // Switched off on /account: send nothing and forget the id instead.
    if (!userId) {
      identifiedId.current = null;
    } else if (!allowAnalytics) {
      identifiedId.current = null;
      stopAnalytics();
    } else if (identifiedId.current !== userId) {
      identifiedId.current = userId;
      identifySignedIn(userId);
    }
  }, [userId, allowAnalytics]);

  const reloadSaved = useCallback(async () => {
    if (!userId) return setSavedIds(null);
    // Row level security limits this to the signed-in user's own rows.
    const { data, error } = await getBrowserClient().from("saved_jobs").select("job_id").not("job_id", "is", null);
    if (!error) setSavedIds(new Set((data ?? []).map((row) => row.job_id as number)));
  }, [userId]);

  useEffect(() => {
    // Load (or clear) the saved ids whenever the signed-in user changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reloadSaved();
  }, [reloadSaved]);

  const saveJob = useCallback(
    async (job: SaveableJob) => {
      const applyUrl = safeHttpUrl(job.url);
      if (!userId || !applyUrl) return "Can't save this job.";
      const { error } = await getBrowserClient()
        .from("saved_jobs")
        .insert({
          user_id: userId,
          job_id: job.id,
          title: job.title.slice(0, 300),
          company_name: job.company_name.slice(0, 200),
          apply_url: applyUrl,
          status: "saved",
        });
      // 23505 = already saved (unique rule): treat as success.
      if (error && error.code !== "23505") return "Couldn't save. Try again.";
      setSavedIds((ids) => new Set(ids ?? []).add(job.id));
      return null;
    },
    [userId],
  );

  const unsaveJob = useCallback(
    async (jobId: number) => {
      if (!userId) return "Sign in first.";
      const { error } = await getBrowserClient().from("saved_jobs").delete().eq("user_id", userId).eq("job_id", jobId);
      if (error) return "Couldn't remove. Try again.";
      setSavedIds((ids) => {
        const next = new Set(ids ?? []);
        next.delete(jobId);
        return next;
      });
      return null;
    },
    [userId],
  );

  const value = useMemo(
    () => ({ user, loading, savedIds, saveJob, unsaveJob, reloadSaved }),
    [user, loading, savedIds, saveJob, unsaveJob, reloadSaved],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
