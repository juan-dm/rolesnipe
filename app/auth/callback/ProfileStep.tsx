"use client";
// The one step after signing up from a Save button: graduation year, languages
// and countries, for people whose profile is still empty. Every answer is
// optional and the whole step can be skipped. The answers go straight to your
// own `profiles` row (row level security), the same one /account edits.
import { useEffect, useRef, useState } from "react";
import type { PendingSave } from "../../../lib/account/pending-save";
import { GRAD_YEARS, PROFILE_COUNTRIES } from "../../../lib/account/profile";
import { LANGUAGE_NAMES } from "../../../lib/public/jobs";
import { getBrowserClient } from "../../../lib/supabase-browser";
import { ChoiceChip } from "../../_components/ChoiceChip";
import { JobOnTrack } from "../../_components/JobOnTrack";

const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

export function ProfileStep({ userId, hasRow, job, onDone }: { userId: string; hasRow: boolean; job: PendingSave; onDone: () => void }) {
  const [gradYear, setGradYear] = useState<number | null>(null);
  const [languages, setLanguages] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const nothingChosen = gradYear === null && languages.length === 0 && countries.length === 0;

  // This replaces "Signing you in…": move the reading position to the new content.
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    const answers = { grad_year: gradYear, languages, countries };
    const profiles = getBrowserClient().from("profiles");
    // Update if the row exists, else create it: "upsert" would also rewrite user_id, which the database doesn't allow.
    const { error } = hasRow ? await profiles.update(answers).eq("user_id", userId) : await profiles.insert({ user_id: userId, ...answers });
    if (!error) return onDone();
    setBusy(false);
    setFailed(true);
  }

  return (
    <div className="mx-auto w-full max-w-xl overflow-hidden rounded-3xl border border-rule bg-surface shadow-[0_30px_70px_-45px_rgba(22,25,26,0.5)]">
      <div className="bg-forest px-5 pb-5 pt-4 text-on-forest sm:px-7 sm:pb-6 sm:pt-6">
        <p role="status" className="mb-3 text-sm font-semibold">
          Saved to your shortlist
        </p>
        <JobOnTrack job={job} saved />
      </div>
      <form onSubmit={(event) => void save(event)} className="flex flex-col gap-5 px-5 pb-5 pt-5 sm:gap-6 sm:px-7 sm:pb-7 sm:pt-7">
        <div>
          <h1 ref={heading} tabIndex={-1} className="display text-balance text-3xl outline-none! sm:text-4xl">
            Which roles can <span className="serif text-[1.1em]">you</span> apply to?
          </h1>
          <p className="mt-2 text-sm text-muted">So “New for you this week” leaves out roles that aren&apos;t open to you.</p>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">I graduate in</legend>
          <div className="mt-2 grid grid-cols-7 gap-1 sm:flex sm:flex-wrap sm:gap-2">
            {GRAD_YEARS.map((year) => (
              <ChoiceChip key={year} type="radio" name="grad-year" checked={gradYear === year} onChange={() => setGradYear(year)} className="w-full rounded-xl sm:rounded-full sm:px-3.5">
                {year}
              </ChoiceChip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-semibold">
            I can work in <span className="font-normal text-muted">(include English if you do)</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
              <ChoiceChip key={code} type="checkbox" checked={languages.includes(code)} onChange={() => setLanguages(toggle(languages, code))}>
                {name}
              </ChoiceChip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-semibold">Countries I&apos;d work in</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {PROFILE_COUNTRIES.map(({ code, name }) => (
              <ChoiceChip key={code} type="checkbox" checked={countries.includes(code)} onChange={() => setCountries(toggle(countries, code))}>
                {name}
              </ChoiceChip>
            ))}
          </div>
        </fieldset>

        <div>
          <div className="flex items-center gap-2">
            <button type="submit" disabled={busy || nothingChosen} className="min-h-12 flex-1 rounded-full bg-accent px-6 font-bold text-on-accent hover:brightness-95 disabled:opacity-50 sm:flex-none">
              {busy ? "Saving…" : "Save my answers"}
            </button>
            <button type="button" onClick={onDone} disabled={busy} className="min-h-12 px-5 font-semibold underline underline-offset-4 disabled:opacity-50">
              Skip
            </button>
          </div>
          {failed && (
            <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
              Your answers weren&apos;t saved. Try again, or skip and fill them in later.
            </p>
          )}
          <p className="mt-3 text-xs text-muted">You can change these any time in Account. Next: back to the role you saved.</p>
        </div>
      </form>
    </div>
  );
}
