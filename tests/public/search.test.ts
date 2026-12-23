// Tests for the search page's whole pipeline (lib/public/search.ts). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { resultLimit, resultWindow, runSearch, searchHref, selectedJobId, sortChoice } from "../../lib/public/search";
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
  const berlinSwe = job({ title: "Software Engineer Intern" });
  const berlinData = job({ title: "Data Analyst Intern", role_family: "data" });
  const londonSwe = job({ title: "Software Engineer Intern", cities: ["London"], countries: ["GB"] });
  const berlinGrad = job({ title: "Software Engineer Graduate", level: "graduate" });
  const senior = job({ title: "Senior Software Engineer", level: "other" });
  const german = job({ title: "Software Engineer Intern", languages_required: ["de"] });
  const stripe = job({ company_name: "Stripe", title: "Backend Intern" });
  const all = [berlinSwe, berlinData, londonSwe, berlinGrad, senior, german, stripe];

  test("no words: every early-career job", () => {
    assert.equal(runSearch(all, {}, TODAY).jobs.length, 6);
  });

  test("a title match ranks above a company match", () => {
    const company = job({ title: "Operations Intern", company_name: "Data Corp" });
    const title = job({ title: "Data Analyst Intern" });
    assert.deepEqual(ids(runSearch([company, title], { q: "data" }, TODAY).jobs).slice(0, 2), [title.id, company.id]);
  });

  test("a word never hides a role: a missing city only moves the job down", () => {
    const result = runSearch(all, { q: "software engineer intern berlin" }, TODAY);
    assert.equal(ids(result.jobs).includes(londonSwe.id), true, "London job is still listed");
    assert.equal(result.fullCount < result.jobs.length, true);
    assert.equal(ids(result.jobs).indexOf(berlinSwe.id) < ids(result.jobs).indexOf(londonSwe.id), true);
  });

  test("a word that names no job returns nothing, not everything", () => {
    assert.equal(runSearch(all, { q: "plumber" }, TODAY).jobs.length, 0);
  });

  test("company names", () => {
    assert.equal(ids(runSearch(all, { q: "stripe" }, TODAY).jobs)[0], stripe.id);
  });

  test("address filters are hard filters and combine with the words", () => {
    const result = runSearch(all, { q: "software engineer", level: "graduate" }, TODAY);
    assert.deepEqual(ids(result.jobs), [berlinGrad.id]);
  });

  test("address filters work without words", () => {
    assert.deepEqual(ids(runSearch(all, { country: "GB" }, TODAY).jobs), [londonSwe.id]);
  });

  test("a deadline in the past is left out", () => {
    const old = job({ deadline: "2026-01-01" });
    assert.equal(ids(runSearch([old], {}, TODAY).jobs).length, 0);
  });

  test("visa words rank jobs that sponsor first and still list the rest", () => {
    const sponsor = job({ visa_sponsorship: "yes", title: "Intern" });
    const plain = job({ title: "Intern" });
    assert.equal(ids(runSearch([plain, sponsor], { q: "intern visa" }, TODAY).jobs)[0], sponsor.id);
  });

  test("?sort= puts the sort inside the match groups", () => {
    const soon = job({ title: "Data Intern", deadline: "2026-12-25" });
    const later = job({ title: "Data Intern Data", deadline: "2027-02-01" });
    assert.deepEqual(ids(runSearch([later, soon], { q: "data", sort: "deadline" }, TODAY).jobs), [soon.id, later.id]);
  });

  test("ticking a filter keeps best match first: the form's usual order is an empty value", () => {
    const best = job({ title: "Data Intern", deadline: "2027-02-01", work_mode: "hybrid" });
    const weaker = job({ title: "Marketing Intern", role_family: "data", deadline: "2026-12-25", work_mode: "hybrid" });
    const form = { q: "data intern", mode: "hybrid", sort: sortChoice({ q: "data intern" }).chosen };
    assert.deepEqual(ids(runSearch([weaker, best], form, TODAY).jobs), [best.id, weaker.id]);
    assert.deepEqual(sortChoice({ q: "data", sort: "deadline" }).chosen, "deadline");
    assert.deepEqual(sortChoice({ q: "data" }).options[0], ["", "Best match"]);
    assert.deepEqual(sortChoice({}).options[0], ["", "Deadline"]);
    assert.equal(sortChoice({ sort: "random", q: "data" }).chosen, "");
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

describe("when nothing matches", () => {
  const software = job({ title: "Software Engineer Intern" });
  const pool = [software, job({ title: "Data Analyst Intern" })];
  test("a misspelt word gets a suggestion that finds roles", () => {
    const result = runSearch(pool, { q: "sotfwre" }, TODAY);
    assert.equal(result.jobs.length, 0);
    assert.equal(result.suggestion, "software");
  });
  test("no suggestion when the correction finds nothing", () => {
    const result = runSearch(pool, { q: "plumber" }, TODAY);
    assert.equal(result.suggestion, null);
  });
  test("closest matches are separate from the results, and nonsense has none", () => {
    const result = runSearch(pool, { q: "software plumber" }, TODAY);
    assert.equal(result.jobs.length, 0);
    assert.equal(result.closest[0].id, software.id, "the job that fits the word best comes first");
    assert.equal(runSearch(pool, { q: "xqzvbn" }, TODAY).closest.length, 0);
  });
  test("a result list has no suggestion or closest matches", () => {
    const result = runSearch(pool, { q: "software" }, TODAY);
    assert.equal(result.suggestion, null);
    assert.deepEqual(result.closest, []);
  });
});

test("pagination continues after the 300-result render cap without skipping any jobs", () => {
  const block = resultWindow({ limit: "300" }, 307);
  assert.deepEqual(block.next, { page: 2, limit: null });
  assert.equal(searchHref({ q: "intern" }, block.next!), "/search?q=intern&page=2");

  const tail = resultWindow({ page: "2" }, 307);
  assert.deepEqual([tail.start, tail.end, tail.next], [300, 307, null]);
  assert.deepEqual(tail.previous, { page: 1, limit: 300 });
  assert.equal(resultWindow({ page: "200" }, 307).page, 2);
  assert.equal(resultWindow({ limit: "285" }, 307).next?.limit, 300);
});
