/**
 * "9 new since Tuesday": what the browser remembers between visits, and the
 * count and words made from it. Plain functions, no browser and no React:
 * tested in tests/public/last-visit.test.ts. app/_components/NewSince.tsx keeps
 * the result in this browser's local storage; it never reaches our servers
 * (said on /privacy).
 */

export const LAST_VISIT_KEY = "rolesnipe-last-visit";

/** Opening a page after this long starts a new visit. Boards are read once a day, so a coffee break isn't one. */
export const VISIT_GAP_MS = 4 * 60 * 60 * 1000;

/**
 * One visit. `at`: when the home page or search was last opened. `upTo`: when we
 * first saw the newest job on the site at that point. New jobs are counted from
 * `upTo`, not from `at`: a job can take an hour to appear, and one that appeared
 * just after the visitor left would never be counted. Both in ms since 1970.
 */
type Visit = { at: number; upTo: number };
/** `before`: the visit before this one, null on a first visit. */
export type Visits = { before: Visit | null; now: Visit };

function isVisit(value: unknown): value is Visit {
  const visit = value as Visit | null;
  return typeof visit === "object" && visit !== null && Number.isFinite(visit.at) && Number.isFinite(visit.upTo);
}

/** The stored text as visits, or null when there is none or it isn't ours. */
export function readVisits(text: string | null): Visits | null {
  if (!text) return null;
  try {
    const value = JSON.parse(text) as Visits | null;
    if (!isVisit(value?.now) || (value.before !== null && !isVisit(value.before))) return null;
    return { before: value.before, now: value.now };
  } catch {
    return null;
  }
}

/** What to remember once the page is open at `now`. `upTo`: the newest job on the site, as that page knows it. */
export function nextVisits(stored: Visits | null, now: number, upTo: number): Visits {
  // Nothing stored, or a time in the future because the device's clock changed: start again.
  if (!stored || stored.now.at > now) return { before: null, now: { at: now, upTo } };
  if (now - stored.now.at >= VISIT_GAP_MS) {
    // No newer job than last time: nothing appeared, or this is an old page from a tab left open for days.
    // Keep the older time, or the next visit would count from then and say "since yesterday".
    return { before: stored.now, now: upTo > stored.now.upTo ? { at: now, upTo } : stored.now };
  }
  // Pages are kept for a few minutes, so the next one opened can be slightly older than the last.
  return { before: stored.before, now: { at: now, upTo: Math.max(upTo, stored.now.upTo) } };
}

/** What NewSince.tsx needs: when we first saw each job in a list, and the newest one on the whole site. In ms. */
export function firstSeenTimes(listed: { first_seen_at: string }[], all: { first_seen_at: string }[]) {
  return {
    firstSeen: listed.map((job) => Date.parse(job.first_seen_at)),
    upTo: all.reduce((newest, job) => Math.max(newest, Date.parse(job.first_seen_at)), 0),
  };
}

/** How many of these jobs, given by when we first saw them, are new since that visit. */
export function countNew(firstSeen: number[], before: Visit): number {
  return firstSeen.filter((time) => time > before.upTo).length;
}

/** The end of "9 new since …", in the visitor's own time zone: "earlier today", "yesterday", "Tuesday", "3 Dec". */
export function sinceText(at: number, now: number): string {
  const [then, today] = [new Date(at), new Date(now)];
  const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const daysAgo = day(today) - day(then);
  if (daysAgo <= 0) return "earlier today";
  if (daysAgo === 1) return "yesterday";
  // From a week back, "Tuesday" would be the wrong Tuesday.
  if (daysAgo < 7) return then.toLocaleDateString("en-GB", { weekday: "long" });
  const year = then.getFullYear() === today.getFullYear() ? undefined : ("numeric" as const);
  return then.toLocaleDateString("en-GB", { day: "numeric", month: "short", year });
}
