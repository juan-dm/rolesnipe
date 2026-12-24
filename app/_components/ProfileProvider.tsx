"use client";
// Reads the signed-in user's profile once for a whole list, so 30 job cards
// don't make 30 requests. Cards and the detail panel read it with useProfile().
// Signed out, or signed in without a profile: the value is "none" and the
// "can I apply?" check stays hidden.
import { createContext, useContext, useEffect, useState } from "react";
import type { Profile } from "../../lib/account/profile";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "./AuthProvider";

export type ProfileState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "no-profile" }
  /** It couldn't be read, so we can't tell whether there is one. */
  | { status: "failed" }
  | { status: "ready"; profile: Profile };

const ProfileContext = createContext<ProfileState>({ status: "loading" });

export function useProfile(): ProfileState {
  return useContext(ProfileContext);
}

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const userId = user?.id ?? null;
  // The row we fetched, tagged with the user it belongs to, so a user change can't show an old profile.
  const [fetched, setFetched] = useState<{ userId: string; profile: Profile | null; failed: boolean } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    // Row level security limits this to the signed-in user's own row.
    getBrowserClient()
      .from("profiles")
      .select("grad_year, languages, countries, role_families")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!cancelled) setFetched({ userId, profile: (data as Profile | null) ?? null, failed: error !== null });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  let state: ProfileState;
  if (loading) state = { status: "loading" };
  else if (!userId) state = { status: "signed-out" };
  else if (fetched?.userId !== userId) state = { status: "loading" };
  else if (fetched.failed) state = { status: "failed" };
  else state = fetched.profile ? { status: "ready", profile: fetched.profile } : { status: "no-profile" };

  return <ProfileContext.Provider value={state}>{children}</ProfileContext.Provider>;
}
