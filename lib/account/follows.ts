/**
 * Following a company (docs/roadmap.md, B17). A follow promises an email, so
 * everything about it stays hidden until the weekly email really sends (B3).
 * Turning it on: apply supabase/migrations/20261225010000_followed_companies.sql,
 * set NEXT_PUBLIC_FOLLOW_COMPANIES=1 and redeploy. No React here: tested in
 * tests/account/follows.test.ts.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

// Read at build time: a NEXT_PUBLIC_ value is written into the browser code.
export const FOLLOWS_ON = process.env.NEXT_PUBLIC_FOLLOW_COMPANIES === "1";

export type FollowedCompany = { id: number; name: string; slug: string };

/**
 * The companies this person follows, by name. Null when they can't be read.
 * Row level security also limits every call here to the person's own rows.
 */
export async function readFollows(db: SupabaseClient, userId: string): Promise<FollowedCompany[] | null> {
  const { data, error } = await db.from("followed_companies").select("companies(id, name, slug)").eq("user_id", userId);
  if (error) return null;
  const companies = (data as unknown as { companies: FollowedCompany | null }[]).flatMap((row) => row.companies ?? []);
  return companies.sort((a, b) => a.name.localeCompare(b.name));
}

/** Whether this person follows the company. Null when that can't be read. */
export async function isFollowing(db: SupabaseClient, userId: string, companyId: number): Promise<boolean | null> {
  const { data, error } = await db
    .from("followed_companies")
    .select("company_id")
    .eq("user_id", userId)
    .eq("company_id", companyId)
    .maybeSingle();
  return error ? null : data !== null;
}

/** Follows or unfollows. True when the database now says what was asked. */
export async function setFollowing(db: SupabaseClient, userId: string, companyId: number, follow: boolean): Promise<boolean> {
  const { error } = follow
    ? await db.from("followed_companies").insert({ user_id: userId, company_id: companyId })
    : await db.from("followed_companies").delete().eq("user_id", userId).eq("company_id", companyId);
  // 23505 = already followed, for example in another tab.
  return !error || (follow && error.code === "23505");
}
