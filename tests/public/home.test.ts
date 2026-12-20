// Tests for lib/public/home.ts: the homepage numbers count early-career jobs only. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { formatCount, siteFigures } from "../../lib/public/home";
import type { PublicJob } from "../../lib/public/jobs";

function job(over: Partial<PublicJob>): PublicJob {
  return {
    id: 1, title: "t", url: "https://x.test", location: null, countries: ["GB"], posted_at: null, first_seen_at: "2026-12-01",
    company_id: 1, company_name: "A", company_slug: "a", company_category: null, level: "intern", role_family: "swe", cities: [],
    work_mode: "not_stated", grad_year_min: null, grad_year_max: null, languages_required: [], duration_months: null,
    start_date: null, visa_sponsorship: "not_stated", student_agreement: "not_stated", deadline: null, salary_min: null,
    salary_max: null, salary_currency: null, salary_period: null, stack: [], ...over,
  };
}

describe("siteFigures", () => {
  test("counts open early-career jobs, distinct companies and distinct countries", () => {
    const f = siteFigures([
      job({ id: 1, company_id: 1, countries: ["GB"] }),
      job({ id: 2, company_id: 1, countries: ["GB", "DE"], level: "graduate" }),
      job({ id: 3, company_id: 2, countries: ["ES"], level: "junior" }),
    ]);
    assert.deepEqual(f, { open: 3, companies: 2, countries: 3 });
  });
  test("a role that isn't early-career counts for nothing", () => {
    const f = siteFigures([job({ id: 1, level: "other", company_id: 9, countries: ["FR"] })]);
    assert.deepEqual(f, { open: 0, companies: 0, countries: 0 });
  });
  test("a role family without a page is left out, so the numbers match the role table", () => {
    const f = siteFigures([job({ id: 1, role_family: "other", company_id: 5, countries: ["NL"] }), job({ id: 2, role_family: "data" })]);
    assert.deepEqual(f, { open: 1, companies: 1, countries: 1 });
  });
  test("no jobs gives zeros", () => {
    assert.deepEqual(siteFigures([]), { open: 0, companies: 0, countries: 0 });
  });
});

describe("formatCount", () => {
  test("groups thousands the same way every time", () => {
    assert.equal(formatCount(1234), "1,234");
    assert.equal(formatCount(7), "7");
  });
});
