/**
 * The weekly numbers behind `npm run metrics`. Plain functions, tested in tests/metrics.test.ts.
 * Weeks run Monday to Sunday, UTC. Only totals come out of here, never a user id.
 */
const DAY = 86_400_000;
export const WEEK = 7 * DAY;

/** Monday 00:00 UTC of the week that holds `time`. (1 January 1970 was a Thursday, so Mondays sit 4 days off.) */
export function weekStart(time: number): number {
  return Math.floor((time - 4 * DAY) / WEEK) * WEEK + 4 * DAY;
}

/** The starts of the last `count` weeks, oldest first, this week last. */
export function lastWeeks(now: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => weekStart(now) - (count - 1 - i) * WEEK);
}

/**
 * For each week: people whose first save was in it, and people who saved in it
 * after a first save in an earlier week. `saves` must hold every save there is,
 * not just the recent ones, or an old user would look new.
 */
export function saversByWeek(saves: { user_id: string; saved_at: string }[], weeks: number[]) {
  const byPerson = new Map<string, Set<number>>();
  for (const save of saves) {
    const active = byPerson.get(save.user_id) ?? new Set<number>();
    byPerson.set(save.user_id, active.add(weekStart(Date.parse(save.saved_at))));
  }
  return weeks.map((week) => {
    const totals = { first: 0, cameBack: 0 };
    for (const active of byPerson.values()) {
      if (!active.has(week)) continue;
      if (Math.min(...active) === week) totals.first++;
      else totals.cameBack++;
    }
    return totals;
  });
}

/**
 * For each week: signed-in people who used the site in it, and regulars, who used
 * it in at least two of the four weeks that end with it. `rows` come from
 * active_weeks; `week` is its Monday, as "YYYY-MM-DD".
 */
export function regularsByWeek(rows: { user_id: string; week: string }[], weeks: number[]) {
  const byPerson = new Map<string, Set<number>>();
  for (const row of rows) {
    const active = byPerson.get(row.user_id) ?? new Set<number>();
    byPerson.set(row.user_id, active.add(weekStart(Date.parse(row.week))));
  }
  return weeks.map((week) => {
    const totals = { active: 0, regulars: 0 };
    for (const active of byPerson.values()) {
      if (active.has(week)) totals.active++;
      if ([0, 1, 2, 3].filter((back) => active.has(week - back * WEEK)).length >= 2) totals.regulars++;
    }
    return totals;
  });
}

/** Where a visit came from: the tag in the link if it had one, or else the site that linked to us. */
export function sourceName(tag: unknown, site: unknown): string {
  const clean = (value: unknown) => String(value ?? "").trim().toLowerCase();
  if (clean(tag)) return clean(tag);
  const from = clean(site).replace(/^www\./, "");
  return !from || from === "$direct" ? "(no link: typed, saved or an app)" : from;
}

export type SourceRow = { week: number; source: string; visits: number; signups: number };

/** One line per source, most sign-ups first, then most visits. The smallest go together in the last line. */
export function bySource(rows: SourceRow[], weekCount: number, most = 15): { source: string; visits: number[]; signups: number[] }[] {
  const lines = new Map<string, { source: string; visits: number[]; signups: number[] }>();
  const add = (source: string, week: number, visits: number, signups: number) => {
    const line = lines.get(source) ?? { source, visits: Array(weekCount).fill(0), signups: Array(weekCount).fill(0) };
    line.visits[week] += visits;
    line.signups[week] += signups;
    lines.set(source, line);
  };
  for (const row of rows) if (row.week >= 0 && row.week < weekCount) add(row.source, row.week, row.visits, row.signups);
  const total = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
  const sorted = [...lines.values()].sort((a, b) => total(b.signups) - total(a.signups) || total(b.visits) - total(a.visits) || a.source.localeCompare(b.source));
  if (sorted.length <= most) return sorted;
  const rest = sorted.slice(most - 1);
  return [
    ...sorted.slice(0, most - 1),
    {
      source: `(${rest.length} smaller sources)`,
      visits: Array.from({ length: weekCount }, (_, week) => total(rest.map((line) => line.visits[week]))),
      signups: Array.from({ length: weekCount }, (_, week) => total(rest.map((line) => line.signups[week]))),
    },
  ];
}
