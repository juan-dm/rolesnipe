// Tests for the homepage "Can I apply?" checker (lib/public/can-apply.ts). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { checkJobs, hasAnswers, markFor, runCheck, searchHref, toCheckJob, NO_INPUT } from "../../lib/public/can-apply";
import { applyFilters, NO_FILTERS, parseFilters, type PublicJob } from "../../lib/public/jobs";

function job(changes: Partial<PublicJob> = {}): PublicJob {
  return {
    id: 1, title: "Intern", url: "https://example.com/1", location: null, countries: ["DE"], posted_at: null,
    first_seen_at: "2026-12-10T10:00:00Z", company_id: 1, company_name: "Acme", company_slug: "acme", company_category: null,
    level: "intern", role_family: "swe", cities: ["Berlin"], work_mode: "not_stated", grad_year_min: null, grad_year_max: null,
    languages_required: [], duration_months: null, start_date: null, visa_sponsorship: "not_stated", student_agreement: "not_stated",
    deadline: null, salary_min: null, salary_max: null, salary_currency: null, salary_period: null, stack: [], ...changes,
  };
}

const jobs: PublicJob[] = [
  job({ id: 1, grad_year_min: 2027, grad_year_max: 2027 }),
  job({ id: 2, grad_year_min: 2026, grad_year_max: 2026, countries: ["GB"], role_family: "data" }),
  job({ id: 3, languages_required: ["de"], countries: ["DE"] }),
  job({ id: 4, languages_required: ["en"], visa_sponsorship: "yes", countries: ["NL"], role_family: "ai" }),
  job({ id: 5, visa_sponsorship: "no", countries: ["FR"] }),
  job({ id: 6, level: "other" }),
];

describe("markFor", () => {
  test("graduation year outside the window is ruled out", () => {
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2028 }, toCheckJob(jobs[0])), "no");
  });
  test("yes when the posting asks for the year or the languages you have; silence on both isn't a yes", () => {
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2027, languages: ["en"] }, toCheckJob(jobs[0])), "yes"); // year stated, languages not
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2027, languages: ["en"] }, toCheckJob(jobs[3])), "yes"); // languages stated, year not
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2027 }, toCheckJob(jobs[3])), "unknown"); // it asks for English, and nobody told us
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2027, languages: ["en"] }, toCheckJob(jobs[4])), "unknown");
    const both = job({ grad_year_min: 2027, grad_year_max: 2027, languages_required: ["de"] });
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2027, languages: ["en"] }, toCheckJob(both)), "no"); // one match doesn't make up for a miss
  });
  test("a missing language rules a job out", () => {
    assert.equal(markFor({ ...NO_INPUT, languages: ["en"] }, toCheckJob(jobs[2])), "no");
    assert.notEqual(markFor({ ...NO_INPUT, languages: ["en", "de"] }, toCheckJob(jobs[2])), "no");
  });
  test("needing a visa: 'no sponsorship' is out, 'not stated' is only possible, 'yes' passes", () => {
    const need = { ...NO_INPUT, needsVisa: true };
    assert.equal(markFor(need, toCheckJob(jobs[4])), "no");
    assert.equal(markFor(need, toCheckJob(jobs[0])), "unknown");
    assert.equal(markFor(need, toCheckJob(jobs[3])), "yes");
    // The right year doesn't make silence on the visa a yes.
    assert.equal(markFor({ ...need, gradYear: 2027 }, toCheckJob(jobs[0])), "unknown");
  });
  test("a posting that asks for something the visitor hasn't told us is unclear, not a yes", () => {
    const both = toCheckJob(job({ id: 9, grad_year_min: 2027, grad_year_max: 2027, languages_required: ["de"] }));
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2027 }, both), "unknown");
    assert.equal(markFor({ ...NO_INPUT, languages: ["de"] }, both), "unknown");
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2027, languages: ["de"] }, both), "yes");
    assert.equal(markFor({ ...NO_INPUT, gradYear: 2027, languages: ["en"] }, both), "no");
  });
  test("not needing a visa ignores the visa line", () => {
    assert.notEqual(markFor(NO_INPUT, toCheckJob(jobs[4])), "no");
  });
});

describe("runCheck", () => {
  const slim = checkJobs(jobs);
  test("only early-career jobs are counted", () => {
    assert.equal(slim.length, 5);
    assert.equal(runCheck(NO_INPUT, slim).total, 5);
  });
  test("with nothing chosen there is nothing to compare: no posting says yes", () => {
    assert.equal(hasAnswers(NO_INPUT), false);
    const result = runCheck(NO_INPUT, slim);
    assert.deepEqual([result.possible, result.saysYes, result.unclear], [5, 0, 5]);
  });
  test("any one answer is enough to compare, and the groups add up", () => {
    for (const input of [{ ...NO_INPUT, gradYear: 2027 }, { ...NO_INPUT, languages: ["en"] }, { ...NO_INPUT, needsVisa: true }]) {
      assert.equal(hasAnswers(input), true);
      const result = runCheck(input, slim);
      assert.equal(result.saysYes, 1);
      assert.equal(result.saysYes + result.unclear, result.possible);
      assert.ok(result.possible < result.total);
    }
  });
  test("one answer: says how many possible jobs ask about the other", () => {
    const onlyYear = runCheck({ ...NO_INPUT, gradYear: 2027 }, slim);
    assert.deepEqual([onlyYear.unclear, onlyYear.askLanguage], [3, 2]); // jobs 3 and 4 name a language
    const onlyLanguage = runCheck({ ...NO_INPUT, languages: ["en"] }, slim);
    assert.deepEqual([onlyLanguage.unclear, onlyLanguage.askYear], [3, 2]); // jobs 1 and 2 name a year
  });
  test("with a visa need, the big number is the one on the button", () => {
    for (const input of [{ ...NO_INPUT, needsVisa: true }, { gradYear: 2027, languages: ["en"], needsVisa: true }]) {
      const result = runCheck(input, slim);
      assert.equal(result.saysYes, result.sponsoring);
    }
  });
  test("breakdowns are about the possible jobs only and sorted by count", () => {
    const result = runCheck({ ...NO_INPUT, gradYear: 2027 }, slim);
    // job 2 (window 2026 only) is ruled out
    assert.equal(result.possible, 4);
    assert.equal(result.byCountry.find((row) => row.key === "GB")?.count, 0);
    assert.equal(result.byFamily[0].key, "swe");
    for (let i = 1; i < result.byFamily.length; i++) assert.ok(result.byFamily[i - 1].count >= result.byFamily[i].count);
  });
  test("same count as the search page's filters (year and languages)", () => {
    for (const input of [{ ...NO_INPUT, gradYear: 2027 }, { ...NO_INPUT, languages: ["en"] }, { gradYear: 2026, languages: ["en", "de"], needsVisa: false }]) {
      const filters = { ...NO_FILTERS, levels: [], gradYear: input.gradYear, languages: input.languages, needsVisa: false, modes: [], sort: "deadline" as const };
      assert.equal(runCheck(input, slim).possible, applyFilters(jobs, filters, "2026-12-21").length);
    }
  });
  test("with a visa need, 'sponsoring' matches what /search?visa=1 shows", () => {
    const input = { ...NO_INPUT, gradYear: 2027, needsVisa: true };
    const filters = { ...NO_FILTERS, levels: [], gradYear: 2027, languages: [], needsVisa: true, modes: [], sort: "deadline" as const };
    assert.equal(runCheck(input, slim).sponsoring, applyFilters(jobs, filters, "2026-12-21").length);
  });
});

describe("tech roles only", () => {
  test("growth, sales and unnamed roles are not counted, and have no row", () => {
    const mixed = [job({ id: 1 }), job({ id: 2, role_family: "growth_gtm" }), job({ id: 3, role_family: "other" })];
    const result = runCheck(NO_INPUT, checkJobs(mixed));
    assert.equal(result.total, 1);
    assert.deepEqual(result.byFamily.map((row) => row.key).sort(), ["ai", "data", "fde_solutions", "product", "swe"]);
  });
  test("the count is the one the link shows", () => {
    const mixed = [...jobs, job({ id: 7, role_family: "growth_gtm" }), job({ id: 8, role_family: "other" })];
    const raw = Object.fromEntries(new URLSearchParams(searchHref({ ...NO_INPUT, gradYear: 2027 }).split("?")[1]));
    const listed = applyFilters(mixed, parseFilters(raw), "2026-12-21").length;
    assert.equal(runCheck({ ...NO_INPUT, gradYear: 2027 }, checkJobs(mixed)).possible, listed);
  });
});

describe("searchHref", () => {
  test("builds the search page's address", () => {
    assert.equal(searchHref(NO_INPUT), "/search?group=tech");
    assert.equal(searchHref({ gradYear: 2027, languages: ["en", "de"], needsVisa: true }), "/search?group=tech&year=2027&lang=en&lang=de&visa=1");
  });
});
