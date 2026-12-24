"use client";
// "9 new since Tuesday", or nothing: how many of the jobs in a list appeared
// since this browser's last visit. The browser keeps the times itself and works
// the number out here; nothing about the visit is sent (lib/public/last-visit.ts).
// Empty until the browser has looked, on a first visit, and when nothing is new.
import Link from "next/link";
import { useEffect, useState } from "react";
import { countNew, LAST_VISIT_KEY, nextVisits, readVisits, sinceText } from "../../lib/public/last-visit";

export function NewSince({
  firstSeen,
  upTo,
  href,
  current = false,
  noun = "",
  className = "",
}: {
  /** When we first saw each job in the list, in ms. */
  firstSeen: number[];
  /** The same for the newest job on the whole site. 0: no jobs, so there is nothing to remember. */
  upTo: number;
  /** The same list, newest first. */
  href: string;
  /** The page already shows that list. Still a link, so keyboard focus stays on it after pressing it. */
  current?: boolean;
  /** "tech role" makes "9 new tech roles since Tuesday". */
  noun?: string;
  className?: string;
}) {
  const [since, setSince] = useState<{ upTo: number; at: number; text: string } | null>(null);

  useEffect(() => {
    if (upTo === 0) return;
    try {
      const now = Date.now();
      const visits = nextVisits(readVisits(localStorage.getItem(LAST_VISIT_KEY)), now, upTo);
      localStorage.setItem(LAST_VISIT_KEY, JSON.stringify(visits));
      // Only the browser knows the last visit, so this can't be worked out while rendering on the server.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSince(visits.before && { ...visits.before, text: sinceText(visits.before.at, now) });
    } catch {
      // The browser blocks storage: say nothing.
    }
  }, [upTo]);

  const count = since ? countNew(firstSeen, since) : 0;
  if (!since || count === 0) return null;
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={`${className} underline-offset-4 ${current ? "" : "underline hover:no-underline"}`}>
      {count} new{noun && ` ${noun}${count === 1 ? "" : "s"}`} since {since.text}
    </Link>
  );
}
