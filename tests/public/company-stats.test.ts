// Tests for lib/public/company-stats.ts. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { countriesOf, earliestDeadline } from "../../lib/public/company-stats";
import type { PublicJob } from "../../lib/public/jobs";

// Only the fields these functions read; the cast keeps the fixtures short.
const job = (changes: Partial<PublicJob>) => ({ title: "Job", countries: ["GB"], deadline: null, ...changes }) as PublicJob;

describe("countriesOf", () => {
  test("most jobs first, ties by code, a job in two countries counts for both", () => {
    const jobs = [job({ countries: ["DE"] }), job({ countries: ["GB", "DE"] }), job({ countries: ["FR"] })];
    assert.deepEqual(countriesOf(jobs), [
      { code: "DE", count: 2 },
      { code: "FR", count: 1 },
      { code: "GB", count: 1 },
    ]);
  });
  test("a repeated country in one job counts once", () => {
    assert.deepEqual(countriesOf([job({ countries: ["GB", "GB"] })]), [{ code: "GB", count: 1 }]);
  });
  test("no jobs, no countries", () => assert.deepEqual(countriesOf([]), []));
});

describe("earliestDeadline", () => {
  test("picks the soonest and names its job", () => {
    const jobs = [job({ title: "B", deadline: "2027-02-01" }), job({ title: "A", deadline: "2027-01-10" }), job({ deadline: null })];
    assert.deepEqual(earliestDeadline(jobs), { date: "2027-01-10", title: "A" });
  });
  test("null when no job states one", () => assert.equal(earliestDeadline([job({})]), null));
});
