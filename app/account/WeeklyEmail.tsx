"use client";
// The switch for the weekly email, on your account page. Hidden until the email
// really sends (WEEKLY_EMAIL_ON in lib/account/weekly-email.ts). Off until you
// turn it on.
import { useEffect, useState } from "react";
import { getBrowserClient } from "../../lib/supabase-browser";

export function WeeklyEmail({ userId, email }: { userId: string; email?: string }) {
  /** null: no row yet, which means off. */
  const [on, setOn] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let gone = false;
    // Row level security limits this to the signed-in user's own row.
    void getBrowserClient()
      .from("email_settings")
      .select("weekly")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (gone) return;
        if (error) return setMessage("Couldn't load this setting. Reload the page to try again.");
        setOn((data as { weekly: boolean } | null)?.weekly ?? null);
        setReady(true);
      });
    return () => {
      gone = true;
    };
  }, [userId]);

  async function toggle() {
    if (busy) return;
    const weekly = !on;
    setBusy(true);
    setMessage("");
    const table = getBrowserClient().from("email_settings");
    const change = () => table.update({ weekly }).eq("user_id", userId);
    let { error } = on === null ? await table.insert({ user_id: userId, weekly }) : await change();
    // 23505: there is a row already, made in another tab.
    if (error?.code === "23505") ({ error } = await change());
    if (!error) setOn(weekly);
    setMessage(error ? "Couldn't save that. Try again." : weekly ? "The weekly email is on." : "The weekly email is off.");
    setBusy(false);
  }

  return (
    <section className="border-t border-foreground/15 pt-6">
      <h2 className="text-lg font-medium">Weekly email</h2>
      <label className="mt-1 flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={on === true} disabled={!ready} onChange={() => void toggle()} className="size-4" />
        Email me new roles that fit my profile
      </label>
      <p className="text-sm opacity-80">
        On Tuesdays, to {email ?? "your Google address"}. One a week at most, and none when there is nothing new. It needs a
        filled-in profile, and every email has a link to stop it.
      </p>
      <p role="status" className="mt-1 text-sm">
        {message}
      </p>
    </section>
  );
}
