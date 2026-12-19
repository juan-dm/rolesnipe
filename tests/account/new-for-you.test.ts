// Tests for lib/account/new-for-you.ts ("new for you this week"). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { matchProfile, profileIsEmpty, seenThisWeek } from "../../lib/account/new-for-you";
import { EMPTY_PROFILE } from "../../lib/account/profile";
import type { PublicJob } from "../../lib/public/jobs";

let nextId = 1;
function job(changes: Partial<PublicJob> = {}): PublicJob {
  const id = nextId++;
  return {
    id, title: `Job ${id}`, url: `https://example.com/${id}`, location: null, countries: ["GB"], posted_at: null,
    first_seen_at: "2026-12-19T10:00:00Z", company_id: 1, company_name: "Acme", company_slug: "acme",
    company_category: null, level: "intern", role_family: "swe", cities: ["London"], work_mode: "not_stated",
    grad_year_min: null, grad_year_max: null, languages_required: [], duration_months: null, start_date: null,
    visa_sponsorship: "not_stated", student_agreement: "not_stated", deadline: null, salary_min: null,
    salary_max: null, salary_currency: null, salary_period: null, stack: [], ...changes,
  };
}
const NOW = new Date("2026-12-23T12:00:00Z");

describe("seenThisWeek", () => {
  test("keeps jobs first seen in the last 7 days, drops older ones", () => {
    const recent = job({ first_seen_at: "2026-12-17T00:00:00Z" });
    const old = job({ first_seen_at: "2026-12-15T00:00:00Z" });
    assert.deepEqual(seenThisWeek([recent, old], NOW).map((j) => j.id), [recent.id]);
  });
  test("reads the database's +00:00 timestamps and sorts newest first", () => {
    const a = job({ first_seen_at: "2026-12-20T08:00:00+00:00" });
    const b = job({ first_seen_at: "2026-12-22T08:00:00.123456+00:00" });
    assert.deepEqual(seenThisWeek([a, b], NOW).map((j) => j.id), [b.id, a.id]);
  });
  test("sends at most 200 jobs", () => {
    const many = Array.from({ length: 250 }, () => job({ first_seen_at: "2026-12-22T00:00:00Z" }));
    assert.equal(seenThisWeek(many, NOW).length, 200);
  });
  test("drops jobs that aren't early-career", () => {
    const other = job({ level: "other" });
    assert.equal(seenThisWeek([other], NOW).length, 0);
  });
});

describe("matchProfile", () => {
  const today = "2026-12-23";
  test("an empty profile matches everything (newest first)", () => {
    const a = job({ first_seen_at: "2026-12-18T00:00:00Z" });
    const b = job({ first_seen_at: "2026-12-20T00:00:00Z" });
    assert.ok(profileIsEmpty(EMPTY_PROFILE));
    assert.deepEqual(matchProfile([a, b], EMPTY_PROFILE, today).map((j) => j.id), [b.id, a.id]);
  });
  test("graduation year: a stated window must include it; no window stays in", () => {
    const profile = { ...EMPTY_PROFILE, grad_year: 2027 };
    const inside = job({ grad_year_min: 2026, grad_year_max: 2027 });
    const outside = job({ grad_year_min: 2028, grad_year_max: 2028 });
    const unstated = job();
    assert.deepEqual(matchProfile([inside, outside, unstated], profile, today).map((j) => j.id).sort(), [inside.id, unstated.id].sort());
  });
  test("languages: a job needing a language you don't have is out", () => {
    const profile = { ...EMPTY_PROFILE, languages: ["en"] };
    const needsGerman = job({ languages_required: ["en", "de"] });
    const english = job({ languages_required: ["en"] });
    assert.deepEqual(matchProfile([needsGerman, english], profile, today).map((j) => j.id), [english.id]);
  });
  test("countries and role families narrow the list", () => {
    const profile = { ...EMPTY_PROFILE, countries: ["DE"], role_families: ["data"] };
    const fits = job({ countries: ["DE"], role_family: "data" });
    const wrongCountry = job({ countries: ["GB"], role_family: "data" });
    const wrongRole = job({ countries: ["DE"], role_family: "swe" });
    const either = job({ countries: ["GB", "DE"], role_family: "data" });
    assert.deepEqual(matchProfile([fits, wrongCountry, wrongRole, either], profile, today).map((j) => j.id).sort(), [fits.id, either.id].sort());
  });
  test("a job whose deadline has passed is out", () => {
    const expired = job({ deadline: "2026-12-01" });
    assert.equal(matchProfile([expired], EMPTY_PROFILE, today).length, 0);
  });
});
