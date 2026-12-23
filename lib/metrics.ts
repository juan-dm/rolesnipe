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
