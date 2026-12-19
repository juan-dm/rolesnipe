"use client";
// "Use my profile" link above the filters: for a signed-in visitor who has a
// profile, it links to this same page with the filters set from the profile
// (graduation year and languages). Nothing is saved; it only builds an address.
import Link from "next/link";
import { useEffect, useState } from "react";
import { profileFilterQuery, type Profile } from "../../lib/account/profile";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "./AuthProvider";

export function UseMyProfile({ path, hidden }: { path: string; hidden?: Record<string, string> }) {
  const { user } = useAuth();
  const [query, setQuery] = useState<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    getBrowserClient()
      .from("profiles")
      .select("grad_year, languages, countries, role_families")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setQuery(profileFilterQuery(data as Profile));
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!userId || !query) return null;
  const params = new URLSearchParams(query);
  for (const [name, value] of Object.entries(hidden ?? {})) params.set(name, value);
  return (
    <Link href={`${path}?${params.toString()}`} className="text-sm underline">
      Use my profile
    </Link>
  );
}
