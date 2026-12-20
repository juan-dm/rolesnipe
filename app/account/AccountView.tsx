"use client";
// The account page, in the browser: reads and saves your own `profiles` row
// straight through the public key (row level security makes sure it can only
// be your row), and the delete button. Your profile is used to build filter
// links (lib/account/profile.ts); it is never sent to any AI.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "../_components/AuthProvider";
import {
  EMPTY_PROFILE,
  GRAD_YEARS,
  PROFILE_COUNTRIES,
  profileListAddress,
  type Profile,
} from "../../lib/account/profile";
import { ANALYTICS_KEY, analyticsAllowed } from "../../lib/analytics-consent";
import { LANGUAGE_NAMES, ROLES } from "../../lib/public/jobs";
import { getBrowserClient } from "../../lib/supabase-browser";

/** Adds the value to the list, or removes it if it is already there. */
function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function AccountView() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [hasRow, setHasRow] = useState(false);
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    getBrowserClient()
      .from("profiles")
      .select("grad_year, languages, countries, role_families")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setLoadFailed(true);
        else if (data) {
          setProfile(data as Profile);
          setHasRow(true);
        }
        setReady(true);
      });
  }, [userId]);

  if (loading) return <p className="text-sm opacity-70">Loading…</p>;
  if (!user) {
    return (
      <p className="text-sm">
        <Link href="/signin?next=/account" className="underline">
          Sign in with Google
        </Link>{" "}
        to see your account.
      </p>
    );
  }
  // If the profile can't be read we can't tell "no row yet" from "row exists",
  // so show no form (saving could then try to insert a duplicate row).
  if (loadFailed) return <p className="text-sm">Couldn&apos;t load your profile. Reload the page to try again.</p>;
  if (!ready) return <p className="text-sm opacity-70">Loading your profile…</p>;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    const db = getBrowserClient();
    // Update if the row exists, else create it. (Not "upsert": that would also
    // try to rewrite user_id, which the database doesn't allow.)
    const { error } = hasRow
      ? await db.from("profiles").update(profile).eq("user_id", user!.id)
      : await db.from("profiles").insert({ user_id: user!.id, ...profile });
    if (error) return setMessage("Couldn't save. Try again.");
    setHasRow(true);
    setMessage("Saved.");
  }

  async function setAnalytics(allowed: boolean) {
    setMessage(null);
    // Saved in your own account; AuthProvider sees the update and turns capture on or off.
    const { error } = await getBrowserClient().auth.updateUser({ data: { [ANALYTICS_KEY]: allowed } });
    if (error) setMessage("Couldn't change the analytics setting. Try again.");
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account, profile and saved jobs? This can't be undone.")) return;
    setMessage(null);
    const db = getBrowserClient();
    const { data } = await db.auth.getSession();
    const response = await fetch("/api/account/delete", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    });
    if (!response.ok) return setMessage("Couldn't delete the account. Try again.");
    await db.auth.signOut({ scope: "local" });
    router.replace("/");
  }

  return (
    <div className="flex flex-col gap-8">
      <p className="text-sm opacity-70">Signed in as {user.email ?? "your Google account"}.</p>
      <form onSubmit={(event) => void save(event)} className="flex flex-col gap-5">
        <label className="flex flex-col gap-1 text-sm font-medium">
          I graduate in
          <select
            value={profile.grad_year ?? ""}
            onChange={(event) => setProfile({ ...profile, grad_year: event.target.value ? Number(event.target.value) : null })}
            className="w-40 rounded border border-foreground/30 bg-background px-2 py-1 font-normal"
          >
            <option value="">Not set</option>
            {GRAD_YEARS.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
        <Checks
          title="I speak"
          options={Object.entries(LANGUAGE_NAMES).map(([value, label]) => ({ value, label }))}
          chosen={profile.languages}
          onToggle={(value) => setProfile({ ...profile, languages: toggle(profile.languages, value) })}
        />
        <Checks
          title="Countries I'd work in"
          options={PROFILE_COUNTRIES.map((c) => ({ value: c.code, label: c.name }))}
          chosen={profile.countries}
          onToggle={(value) => setProfile({ ...profile, countries: toggle(profile.countries, value) })}
        />
        <Checks
          title="Role families"
          options={ROLES.map((role) => ({ value: role.family, label: role.label }))}
          chosen={profile.role_families}
          onToggle={(value) => setProfile({ ...profile, role_families: toggle(profile.role_families, value) })}
        />
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="rounded bg-foreground px-4 py-1.5 text-sm font-medium text-background">
            Save profile
          </button>
          <Link href={profileListAddress(profile)} className="text-sm underline">
            Use my profile
          </Link>
          {message && <span className="text-sm">{message}</span>}
        </div>
      </form>
      <section className="border-t border-foreground/15 pt-6">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={analyticsAllowed(user)}
            onChange={(event) => void setAnalytics(event.target.checked)}
            className="size-4"
          />
          Allow product analytics
        </label>
        <p className="mt-1 text-sm opacity-80">
          On: PostHog gets your random account id with the pages you open, so we can count returning people. Off: it gets
          nothing tied to you. See the <Link href="/privacy" className="underline">privacy page</Link>.
        </p>
      </section>
      <section className="border-t border-foreground/15 pt-6">
        <h2 className="text-lg font-medium">Delete my account and data</h2>
        <p className="mt-1 text-sm opacity-80">Removes your account, profile and saved jobs at once.</p>
        <button
          type="button"
          onClick={() => void deleteAccount()}
          className="mt-3 rounded border border-red-700 px-4 py-1.5 text-sm font-medium text-red-700"
        >
          Delete my account and data
        </button>
      </section>
    </div>
  );
}

function Checks({
  title,
  options,
  chosen,
  onToggle,
}: {
  title: string;
  options: { value: string; label: string }[];
  chosen: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{title}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {options.map((option) => (
          <label key={option.value} className="flex items-center gap-2">
            <input type="checkbox" checked={chosen.includes(option.value)} onChange={() => onToggle(option.value)} className="size-4" />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
