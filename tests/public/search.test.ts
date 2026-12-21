// Tests for the search page's whole pipeline (lib/public/search.ts). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { resultLimit, runSearch, searchHref, selectedJobId } from "../../lib/public/search";
import type { PublicJob } from "../../lib/public/jobs";

let nextId = 1;
function job(changes: Partial<PublicJob> = {}): PublicJob {
  const id = nextId++;
  return {
    id, title: `Job ${id}`, url: `https://example.com/${id}`, location: null, countries: ["DE"], posted_at: null,
    first_seen_at: "2026-12-10T10:00:00Z", company_id: 1, company_name: "Acme", company_slug: "acme", company_category: null,
    level: "intern", role_family: "swe", cities: ["Berlin"], work_mode: "not_stated", grad_year_min: null, grad_year_max: null,
    languages_required: [], duration_months: null, start_date: null, visa_sponsorship: "not_stated", student_agreement: "not_stated",
    deadline: null, salary_min: null, salary_max: null, salary_currency: null, salary_period: null, stack: [], ...changes,
  };
}
const ids = (jobs: PublicJob[]) => jobs.map((j) => j.id);
const TODAY = "2026-12-19";

describe("runSearch", () => {
  const berlinSwe = job();
  const berlinData = job({ role_family: "data" });
  const londonSwe = job({ cities: ["London"], countries: ["GB"] });
  const berlinGrad = job({ level: "graduate" });
  const senior = job({ level: "other" });
  const german = job({ languages_required: ["de"] });
  const stripe = job({ company_name: "Stripe", title: "Backend Intern" });
  const all = [berlinSwe, berlinData, londonSwe, berlinGrad, senior, german, stripe];

  test("words become role, level and city", () => {
    const result = runSearch(all, { q: "SWE internship in Berlin" }, TODAY);
    assert.deepEqual(ids(result.jobs).sort(), ids([berlinSwe, german, stripe]).sort());
  });

  test("no words: every early-career job", () => {
    assert.equal(runSearch(all, {}, TODAY).jobs.length, 6);
  });

  test("english only keeps jobs that need no other language", () => {
    const result = runSearch(all, { q: "intern in Berlin english only" }, TODAY);
    assert.equal(ids(result.jobs).includes(german.id), false);
    assert.equal(ids(result.jobs).includes(berlinSwe.id), true);
  });

  test("leftover words search title and company", () => {
    assert.deepEqual(ids(runSearch(all, { q: "stripe" }, TODAY).jobs), [stripe.id]);
    assert.deepEqual(ids(runSearch(all, { q: "stripe intern berlin" }, TODAY).jobs), [stripe.id]);
  });

  test("explicit address filters win over the words", () => {
    const result = runSearch(all, { q: "internship in Berlin", level: "graduate" }, TODAY);
    assert.deepEqual(ids(result.jobs), [berlinGrad.id]);
    assert.equal(result.overridden.has("level"), true);
  });

  test("a deadline in the past is left out", () => {
    const old = job({ deadline: "2026-01-01" });
    assert.equal(ids(runSearch([old], {}, TODAY).jobs).length, 0);
  });

  test("visa words keep only jobs that sponsor", () => {
    const sponsor = job({ visa_sponsorship: "yes" });
    assert.deepEqual(ids(runSearch([berlinSwe, sponsor], { q: "intern with visa" }, TODAY).jobs), [sponsor.id]);
  });
});


describe("addresses", () => {
  test("searchHref keeps the text and filters, drops job and limit unless asked", () => {
    const raw = { q: "intern in Berlin", level: ["intern", "junior"], year: "2027", lang: "en", job: "5", limit: "60" };
    assert.equal(searchHref(raw), "/search?q=intern+in+Berlin&level=intern&level=junior&lang=en&year=2027");
    assert.equal(searchHref(raw, { job: 9 }), "/search?q=intern+in+Berlin&level=intern&level=junior&lang=en&year=2027&job=9");
    assert.equal(searchHref(raw, { q: "intern" }).startsWith("/search?q=intern&level"), true);
    assert.equal(searchHref(raw, { limit: 90 }).endsWith("&limit=90"), true);
    assert.equal(searchHref({}), "/search");
    assert.equal(searchHref({ q: "  " }), "/search");
  });
  test("resultLimit and selectedJobId ignore nonsense", () => {
    assert.equal(resultLimit({}), 30);
    assert.equal(resultLimit({ limit: "60" }), 60);
    assert.equal(resultLimit({ limit: "9999" }), 300);
    assert.equal(resultLimit({ limit: "abc" }), 30);
    assert.equal(resultLimit({ limit: "5" }), 30);
    assert.equal(selectedJobId({ job: "12" }), 12);
    assert.equal(selectedJobId({ job: "x" }), null);
    assert.equal(selectedJobId({ job: "-3" }), null);
  });
});
