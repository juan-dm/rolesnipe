import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { moveFields, type Status } from "../../lib/account/board";
import { applicationProgress, localDate } from "../../lib/account/progress";

const row = (status: Status, applied_on: string | null = null) => ({ status, applied_on });

describe("application progress", () => {
  test("uses the local date on either side of midnight", () => {
    assert.equal(localDate(new Date(2027, 0, 3, 23, 59)), "2027-01-03");
    assert.equal(localDate(new Date(2027, 0, 4, 0, 1)), "2027-01-04");
  });

  test("28 December through Sunday 3 January are one week, Monday starts the next", () => {
    const rows = [row("interview", "2026-12-27"), row("applied", "2026-12-28"), row("offer", "2027-01-03")];
    assert.equal(applicationProgress(rows, "2027-01-03").thisWeek, 2);
    const monday = applicationProgress(rows, "2027-01-04");
    assert.equal(monday.thisWeek, 0);
    assert.equal(monday.lastFourWeeks, 3);
    assert.equal(monday.waiting, 1);
  });

  test("four weeks start three Mondays ago and end today, even midweek", () => {
    const rows = [
      row("rejected", "2026-12-13"),
      row("rejected", "2026-12-14"),
      row("interview", "2027-01-06"),
      row("offer", "2027-01-07"),
      row("applied", "2040-01-01"),
      row("applied", "1999-01-01"),
    ];
    assert.deepEqual(applicationProgress(rows, "2027-01-06"), {
      thisWeek: 1, lastFourWeeks: 2, waiting: 2, missingDate: false, hasApplications: true,
    });
  });

  test("a card moved back to Saved is no longer an application", () => {
    const today = "2026-12-24";
    const applied = { ...row("saved"), ...moveFields(row("saved"), "applied", today) };
    const back = { ...applied, ...moveFields(applied, "saved", today) };
    assert.equal(back.applied_on, today);
    assert.deepEqual(applicationProgress([back], today), {
      thisWeek: 0, lastFourWeeks: 0, waiting: 0, missingDate: false, hasApplications: false,
    });
  });

  test("distinguishes saved jobs from applications without dates", () => {
    const today = "2026-12-24";
    assert.equal(applicationProgress([], today).hasApplications, false);
    assert.equal(applicationProgress([row("saved")], today).hasApplications, false);
    const rows = [row("applied"), row("interview"), row("offer"), row("rejected")];
    assert.deepEqual(applicationProgress(rows, today), {
      thisWeek: 0, lastFourWeeks: 0, waiting: 1, missingDate: true, hasApplications: true,
    });
  });

  test("the first move counts once, later moves keep the date, edits and removals change totals", () => {
    const today = "2026-12-24";
    const saved = row("saved");
    const applied = { ...saved, ...moveFields(saved, "applied", today) };
    assert.deepEqual(applicationProgress([applied], today), {
      thisWeek: 1, lastFourWeeks: 1, waiting: 1, missingDate: false, hasApplications: true,
    });
    for (const status of ["interview", "offer", "rejected"] as const) {
      const moved = { ...applied, ...moveFields(applied, status, today) };
      const progress = applicationProgress([moved], today);
      assert.equal(progress.thisWeek, 1);
      assert.equal(progress.waiting, 0);
    }
    const edited = { ...applied, applied_on: "2026-12-20" };
    assert.equal(applicationProgress([edited], today).thisWeek, 0);
    assert.equal(applicationProgress([edited], today).lastFourWeeks, 1);
    assert.equal(applicationProgress([], today).lastFourWeeks, 0);
  });
});
