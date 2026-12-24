// Tests for lib/public/hero.ts: which job and companies the homepage shows. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { eligibilityScore, heroScore, pickHeroJob, pickHeroPool, topCompanies } from "../../lib/public/hero";
import type { PublicJob } from "../../lib/public/jobs";

function job(over: Partial<PublicJob>): PublicJob {
  return {
    id: 1, title: "t", url: "https://x.test", location: null, countries: ["GB"], posted_at: null, first_seen_at: "2026-12-01",
    company_id: 1, company_name: "A", company_slug: "a", company_category: null, level: "intern", role_family: "swe", cities: ["London"],
    work_mode: "not_stated", grad_year_min: null, grad_year_max: null, languages_required: [], duration_months: null,
    start_date: null, visa_sponsorship: "not_stated", student_agreement: "not_stated", deadline: null, salary_min: null,
    salary_max: null, salary_currency: null, salary_period: null, stack: [], ...over,
  };
}

const FULL = { deadline: "2027-02-01", grad_year_min: 2027, grad_year_max: 2028, languages_required: ["en"], visa_sponsorship: "yes" as const };

describe("eligibilityScore", () => {
  test("one point per stated fact", () => {
    assert.equal(eligibilityScore(job({})), 0);
    assert.equal(eligibilityScore(job(FULL)), 4);
    assert.equal(eligibilityScore(job({ visa_sponsorship: "no" })), 1);
  });
});

describe("heroScore", () => {
  test("visa and deadline count double, a tech role adds one", () => {
    assert.equal(heroScore(job({ role_family: "growth_gtm", visa_sponsorship: "yes" })), 3);
    assert.equal(heroScore(job({ role_family: "swe", deadline: "2027-01-01" })), 1 + 2 + 1);
  });
  test("a visa answer beats a graduation year for the hero", () => {
    const withVisa = job({ id: 9, role_family: "swe", visa_sponsorship: "no" });
    const withYear = job({ id: 1, role_family: "swe", grad_year_min: 2027, grad_year_max: 2027 });
    assert.equal(pickHeroJob([withYear, withVisa])?.id, 9);
  });
});

describe("pickHeroJob", () => {
  test("takes the job with the most facts stated", () => {
    const pick = pickHeroJob([job({ id: 1 }), job({ id: 2, ...FULL }), job({ id: 3, deadline: "2027-01-01" })]);
    assert.equal(pick?.id, 2);
  });
  test("ties go to the sooner deadline, then the lower id", () => {
    const a = job({ id: 5, ...FULL, deadline: "2027-03-01" });
    const b = job({ id: 6, ...FULL, deadline: "2027-02-01" });
    const c = job({ id: 4, ...FULL, deadline: "2027-02-01" });
    assert.equal(pickHeroJob([a, b, c])?.id, 4);
  });
  test("skips jobs that are not early-career, have no city or no role page", () => {
    const pick = pickHeroJob([
      job({ id: 1, level: "other", ...FULL }),
      job({ id: 2, cities: [], ...FULL }),
      job({ id: 3, role_family: "other", ...FULL }),
      job({ id: 4 }),
    ]);
    assert.equal(pick?.id, 4);
  });
  test("no usable job gives null", () => {
    assert.equal(pickHeroJob([]), null);
  });
});

describe("topCompanies", () => {
  test("ranks companies by early-career jobs, ties by name, and honours the limit", () => {
    const jobs = [
      job({ id: 1, company_slug: "b", company_name: "B" }),
      job({ id: 2, company_slug: "a", company_name: "A" }),
      job({ id: 3, company_slug: "c", company_name: "C" }),
      job({ id: 4, company_slug: "c", company_name: "C", level: "junior" }),
      job({ id: 5, company_slug: "d", company_name: "D", level: "other" }),
    ];
    assert.deepEqual(topCompanies(jobs, 3), [
      { slug: "c", name: "C", count: 2 },
      { slug: "a", name: "A", count: 1 },
      { slug: "b", name: "B", count: 1 },
    ]);
  });
});

describe("topCompanies counts tech roles only", () => {
  test("a company with only growth roles is left out", () => {
    const jobs = [job({ id: 1, company_slug: "a", company_name: "A" }), job({ id: 2, company_slug: "a", company_name: "A", role_family: "growth_gtm" }), job({ id: 3, company_slug: "b", company_name: "B", role_family: "growth_gtm" })];
    assert.deepEqual(topCompanies(jobs, 5), [{ slug: "a", name: "A", count: 1 }]);
  });
});

describe("pickHeroPool", () => {
  const wk = (id: number, slug: string, over: Partial<PublicJob> = {}) => job({ id, company_slug: slug, company_name: slug, ...over });

  test("covers each role type before repeating one, one job per company", () => {
    const pool = pickHeroPool([
      wk(1, "stripe", { role_family: "swe", level: "intern" }),
      wk(2, "google", { role_family: "swe", level: "intern" }),
      wk(3, "palantir", { role_family: "ai", level: "intern" }),
      wk(4, "databricks", { role_family: "product", level: "graduate" }),
      wk(5, "stripe", { role_family: "data", level: "intern" }),
    ], 3, 1);
    assert.deepEqual(pool.map((j) => j.id).sort(), [1, 3, 4]);
    assert.equal(new Set(pool.map((j) => j.company_slug)).size, pool.length);
  });
  test("the best-read job of a type goes first", () => {
    const pool = pickHeroPool([wk(1, "stripe"), wk(2, "google", FULL)], 1, 1);
    assert.equal(pool[0].id, 2);
  });
  test("skips unknown companies, growth roles, other levels, no city", () => {
    const pool = pickHeroPool([
      wk(1, "nobody-co"),
      wk(2, "stripe", { role_family: "growth_gtm" }),
      wk(3, "google", { level: "other" }),
      wk(4, "meta", { cities: [] }),
    ], 12, 0);
    assert.deepEqual(pool, []);
  });
  test("fills with other tech jobs when well-known companies give too few", () => {
    const pool = pickHeroPool([wk(1, "stripe"), wk(2, "nobody-co"), wk(3, "other-co")], 12, 3);
    assert.deepEqual(pool.map((j) => j.id).sort(), [1, 2, 3]);
  });
  test("a closed job is gone once the input no longer has it", () => {
    const open = [wk(1, "stripe"), wk(2, "google")];
    assert.equal(pickHeroPool(open, 12, 1).length, 2);
    assert.equal(pickHeroPool(open.slice(1), 12, 1).length, 1);
  });
});
