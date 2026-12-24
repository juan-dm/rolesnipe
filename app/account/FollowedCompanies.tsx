"use client";
// The companies you follow, on your account page. Hidden with the Follow button
// until the weekly email sends (FOLLOWS_ON in lib/account/follows.ts).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { readFollows, setFollowing, type FollowedCompany } from "../../lib/account/follows";
import { getBrowserClient } from "../../lib/supabase-browser";

export function FollowedCompanies({ userId }: { userId: string }) {
  const [companies, setCompanies] = useState<FollowedCompany[] | null>(null);
  const [message, setMessage] = useState("Loading…");
  const [busy, setBusy] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let gone = false;
    void readFollows(getBrowserClient(), userId).then((list) => {
      if (gone) return;
      setCompanies(list);
      setMessage(list ? "" : "Couldn't load the companies you follow. Reload the page to try again.");
    });
    return () => {
      gone = true;
    };
  }, [userId]);

  async function unfollow(company: FollowedCompany) {
    setBusy(company.id);
    const done = await setFollowing(getBrowserClient(), userId, company.id, false);
    if (done) {
      setCompanies((list) => (list ?? []).filter((item) => item.id !== company.id));
      heading.current?.focus(); // the pressed button goes away with its company
    }
    setMessage(done ? `You no longer follow ${company.name}.` : `Couldn't unfollow ${company.name}. Try again.`);
    setBusy(null);
  }

  return (
    <section className="border-t border-foreground/15 pt-6">
      <h2 ref={heading} tabIndex={-1} className="text-lg font-medium outline-none">Companies you follow</h2>
      {companies?.length === 0 && (
        <p className="mt-1 text-sm opacity-80">
          None yet. Press Follow on a <Link href="/companies" className="underline">company&apos;s page</Link>.
        </p>
      )}
      {companies !== null && companies.length > 0 && (
        <ul className="mt-2 divide-y divide-foreground/10">
          {companies.map((company) => (
            <li key={company.id} className="flex items-center justify-between gap-4 text-sm">
              <Link href={`/companies/${company.slug}`} className="min-w-0 break-words py-3 underline">
                {company.name}
              </Link>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void unfollow(company)}
                className="min-h-11 shrink-0 underline disabled:opacity-50"
              >
                Unfollow<span className="sr-only">&nbsp;{company.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-1 text-sm">
        {message}
      </p>
    </section>
  );
}
