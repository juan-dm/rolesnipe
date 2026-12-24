"use client";
// The homepage "Can I apply?" checker. Three inputs (graduation year, languages,
// "need a visa?") and counts that update on every change, from a slim copy of the
// open jobs that the server page passes in (no request when you click). Before the
// first answer it only asks: "you can apply to all of them" would tell nobody anything.
// The maths is lib/public/can-apply.ts, which reuses the ✓/✗/? check. Needs no
// sign-in; a signed-in visitor can save the year and languages to their profile
// and gets them prefilled. The rest of the homepage stays static.
import Link from "next/link";
import { useMemo, useState } from "react";
import { EMPTY_PROFILE, GRAD_YEARS } from "../../lib/account/profile";
import { hasAnswers, runCheck, searchHref, type CheckInput, type CheckJob, type Tally } from "../../lib/public/can-apply";
import { LANGUAGE_NAMES } from "../../lib/public/jobs";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "./AuthProvider";
import { ChoiceChip } from "./ChoiceChip";
import { ProfileProvider, useProfile } from "./ProfileProvider";

const LANGUAGE_CODES = Object.keys(LANGUAGE_NAMES);
const NO_LANGUAGES: string[] = []; // one shared empty list, so the memo below doesn't re-run every render

function Bars({ title, rows, total }: { title: string; rows: Tally[]; total: number }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wide opacity-85">{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {rows.map((row) => (
          <li key={row.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
            <span className="truncate">{row.label}</span>
            <span className="tabular-nums">{row.count}</span>
            <span aria-hidden="true" className="col-span-2 block h-1.5 overflow-hidden rounded-full bg-on-forest/20">
              <span
                className="block h-full rounded-full bg-accent motion-safe:transition-[width] motion-safe:duration-300"
                style={{ width: `${total > 0 ? Math.max(row.count > 0 ? 2 : 0, (row.count / total) * 100) : 0}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Checker({ jobs }: { jobs: CheckJob[] }) {
  const { user } = useAuth();
  const profileState = useProfile();
  const saved = profileState.status === "ready" ? profileState.profile : null;

  // What the visitor changed; anything they haven't touched falls back to their saved profile, then to "any".
  const [edit, setEdit] = useState<Partial<CheckInput>>({});
  const gradYear = edit.gradYear !== undefined ? edit.gradYear : (saved?.grad_year ?? null);
  const languages = edit.languages ?? saved?.languages ?? NO_LANGUAGES;
  const needsVisa = edit.needsVisa ?? false;
  const input = useMemo<CheckInput>(() => ({ gradYear, languages, needsVisa }), [gradYear, languages, needsVisa]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const result = useMemo(() => runCheck(input, jobs), [input, jobs]);
  const href = searchHref(input);

  function change(changes: Partial<CheckInput>) {
    setMessage(null);
    setEdit({ ...edit, ...changes });
  }

  function toggleLanguage(code: string) {
    change({ languages: languages.includes(code) ? languages.filter((item) => item !== code) : [...languages, code] });
  }

  async function save() {
    if (!user) return;
    setBusy(true);
    setMessage(null);
    const db = getBrowserClient();
    // Only these two columns: the countries and role families already in the profile stay as they are.
    const values = { grad_year: gradYear, languages };
    const { error } =
      profileState.status === "ready"
        ? await db.from("profiles").update(values).eq("user_id", user.id)
        : await db.from("profiles").insert({ user_id: user.id, ...EMPTY_PROFILE, ...values });
    setBusy(false);
    setMessage(error ? "Couldn't save. Try again." : "Saved to your profile.");
  }

  const answered = hasAnswers(input);
  const ruledOut = result.total - result.possible;
  const sentence = answered
    ? `Of ${result.total} open tech roles, ${result.saysYes} ${result.saysYes === 1 ? "says" : "say"} yes and ${result.unclear} ${result.unclear === 1 ? "is" : "are"} unclear.`
    : `${result.total} open tech roles.`;
  // One answer isn't enough for a posting that asks about the other.
  const missing =
    languages.length === 0 && result.askLanguage > 0
      ? `${result.askLanguage} of these ${result.askLanguage === 1 ? "asks" : "ask"} for a language. Add yours to see which ones fit.`
      : gradYear === null && result.askYear > 0
        ? `${result.askYear} of these ${result.askYear === 1 ? "names" : "name"} a graduation year. Add yours to see which ones fit.`
        : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
      <form onSubmit={(event) => event.preventDefault()} className="space-y-7">
        <div>
          <label htmlFor="check-year" className="text-sm font-semibold">
            When do you graduate?
          </label>
          <select
            id="check-year"
            value={gradYear ?? ""}
            onChange={(event) => change({ gradYear: event.target.value === "" ? null : Number(event.target.value) })}
            className="mt-2 block min-h-11 w-full max-w-xs rounded-xl border border-foreground/40 bg-background px-3"
          >
            <option value="">Any year</option>
            {GRAD_YEARS.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Languages you speak</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {LANGUAGE_CODES.map((code) => (
              <ChoiceChip key={code} type="checkbox" checked={languages.includes(code)} onChange={() => toggleLanguage(code)}>
                {LANGUAGE_NAMES[code]}
              </ChoiceChip>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Pick none to see every language.</p>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">Need a visa?</legend>
          <div className="mt-2 flex gap-2">
            {[
              { value: false, label: "No" },
              { value: true, label: "Yes" },
            ].map((option) => (
              <ChoiceChip key={option.label} type="radio" name="check-visa" checked={needsVisa === option.value} onChange={() => change({ needsVisa: option.value })}>
                {option.label}
              </ChoiceChip>
            ))}
          </div>
        </fieldset>

        <div className="min-h-11 text-sm">
          {user ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                onClick={save}
                disabled={busy}
                className="min-h-11 rounded-full border border-foreground px-5 font-semibold hover:bg-foreground hover:text-background disabled:opacity-60"
              >
                Save to your profile
              </button>
              <span role="status" className="text-muted">
                {message ?? "Saves the year and languages (not the visa answer)."}
              </span>
            </div>
          ) : (
            <p className="text-muted">
              <Link href="/signin" className="underline">
                Sign in
              </Link>{" "}
              to save these to your profile. Not needed to use the checker.
            </p>
          )}
        </div>
      </form>

      <div className="rounded-3xl bg-forest p-6 text-on-forest sm:p-8">
        <p className="sr-only" role="status">
          {sentence}
        </p>
        {answered ? (
          <>
            <div aria-hidden="true" className="flex flex-wrap items-end gap-x-10 gap-y-4">
              <div>
                <span className="numeral block text-7xl tabular-nums sm:text-8xl">{result.saysYes}</span>
                <span className="mt-1 block text-lg">{result.saysYes === 1 ? "says yes" : "say yes"}</span>
              </div>
              <div className="opacity-85">
                <span className="numeral block text-5xl tabular-nums sm:text-6xl">{result.unclear}</span>
                <span className="mt-1 block text-lg">unclear</span>
              </div>
            </div>
            {missing && <p className="mt-4 max-w-md text-sm font-semibold">{missing}</p>}
            <p className="mt-4 max-w-md text-xs leading-relaxed opacity-85">
              {needsVisa
                ? "Yes: the posting offers a visa, and nothing we read in it rules you out."
                : "Yes: the posting asks for your languages or your year, and nothing we read in it rules you out."}{" "}
              Unclear: we found no answer in the posting{missing && !needsVisa && ", or you haven’t told us yet"}.{" "}
              {ruledOut > 0 && `${ruledOut} more ${ruledOut === 1 ? "rules" : "rule"} you out. `}
              Few postings give every detail, so read them before you apply.
            </p>
          </>
        ) : (
          <div>
            <p className="display max-w-md text-balance text-3xl sm:text-4xl">Which of these {result.total} tech roles fit you?</p>
            <p className="mt-4 max-w-md text-sm leading-relaxed opacity-85">
              Add your languages and the year you graduate. We compare them with what each posting asks for.
            </p>
          </div>
        )}

        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <Bars title="By country" rows={result.byCountry} total={result.possible} />
          <Bars title="By role" rows={result.byFamily} total={result.possible} />
        </div>

        <Link href={href} className="mt-8 inline-flex min-h-12 items-center rounded-full bg-on-forest px-7 font-semibold text-forest hover:opacity-90">
          {needsVisa ? `See the ${result.sponsoring} that ${result.sponsoring === 1 ? "sponsors" : "sponsor"}` : answered ? `See all ${result.possible}` : `See all ${result.total} tech roles`}
        </Link>
      </div>
    </div>
  );
}

export function CanApplyChecker({ jobs }: { jobs: CheckJob[] }) {
  return (
    <ProfileProvider>
      <Checker jobs={jobs} />
    </ProfileProvider>
  );
}
