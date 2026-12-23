import assert from "node:assert/strict";
import { test } from "node:test";
import { lastWeeks, saversByWeek, weekStart } from "../lib/metrics";

const iso = (time: number) => new Date(time).toISOString();

test("a week runs from Monday 00:00 to Sunday, UTC", () => {
  for (const day of ["2026-12-21T00:00:00Z", "2026-12-23T17:00:00Z", "2026-12-27T23:59:59Z"])
    assert.equal(iso(weekStart(Date.parse(day))), "2026-12-21T00:00:00.000Z");
  assert.equal(iso(weekStart(Date.parse("2026-12-20T23:59:59Z"))), "2026-12-14T00:00:00.000Z");
});

test("someone counts once as new, then once in each later week they save", () => {
  const weeks = lastWeeks(Date.parse("2026-12-23T12:00:00Z"), 3);
  assert.deepEqual(weeks.map((week) => iso(week).slice(0, 10)), ["2026-12-07", "2026-12-14", "2026-12-21"]);
  const save = (user_id: string, day: string) => ({ user_id, saved_at: `2026-${day}T10:00:00Z` });
  const totals = saversByWeek([
    save("a", "12-08"), save("a", "12-09"), save("a", "12-22"), save("a", "12-23"), // new, away a week, back
    save("b", "12-15"), save("b", "12-16"), // twice in one week isn't coming back
    save("c", "11-02"), save("c", "12-22"), // first save before the weeks shown
  ], weeks);
  assert.deepEqual(totals, [{ first: 1, cameBack: 0 }, { first: 1, cameBack: 0 }, { first: 0, cameBack: 2 }]);
});
