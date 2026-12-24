// Titles and descriptions of the role, city and company pages. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { roleBySlug, type PublicJob } from "../../lib/public/jobs";
import { companyPageText, levelsText, rolePageText } from "../../lib/public/page-text";

const job = (changes: Partial<PublicJob>) =>
  ({ level: "intern", role_family: "data", cities: ["Berlin"], company_name: "Acme", ...changes }) as PublicJob;
const data = roleBySlug("data")!;
const solutions = roleBySlug("solutions-engineering")!;

describe("levelsText", () => {
  test("names only the levels that are open", () => {
    const text = (...levels: PublicJob["level"][]) => levelsText(levels.map((level) => job({ level })));
    assert.equal(text("junior", "intern", "graduate"), "internships, graduate and junior roles");
    assert.equal(text("intern"), "internships");
    assert.equal(text("intern", "junior"), "internships and junior roles");
    assert.equal(text("graduate", "junior"), "graduate and junior roles");
    assert.equal(text("junior"), "junior roles");
    assert.equal(text(), "early-career roles");
  });
});

describe("rolePageText", () => {
  test("a role page names its cities and companies, biggest first", () => {
    const jobs = [job({ cities: ["Paris"], company_name: "Beta" }), job({}), job({ level: "junior" })];
    assert.deepEqual(rolePageText(data, jobs), {
      title: "Data internships and junior roles",
      description: "Data internships and junior roles in Berlin and Paris at Acme and Beta. Check whether you can apply.",
    });
  });
  test("a city page names the city once, and says 'and more' after three companies", () => {
    const jobs = ["D", "C", "B", "A"].map((company_name) => job({ company_name }));
    assert.equal(rolePageText(data, jobs, "Berlin").description, "Data internships in Berlin at A, B, C and more. Check whether you can apply.");
  });
  test("a long page still fits in a search result", () => {
    const jobs = ["The Exploration Company", "Marvel Fusion Laboratories", "Quantum Systems International", "Isar Aerospace"].flatMap(
      (company_name) => [job({ company_name }), job({ company_name, level: "junior" }), job({ company_name, level: "graduate" })],
    );
    const { description } = rolePageText(solutions, jobs, "Frankfurt am Main");
    assert.ok(description.length <= 155, `${description.length}: ${description}`);
    assert.ok(description.endsWith("Check whether you can apply."));
  });
  test("a page with no jobs still makes sense", () => {
    assert.equal(rolePageText(data, []).description, "Data early-career roles. Check whether you can apply.");
  });
});

describe("companyPageText", () => {
  test("names the kinds of role and the cities", () => {
    const jobs = [job({ role_family: "ai" }), job({ role_family: "ai", cities: ["Paris"] }), job({ role_family: "swe" })];
    assert.deepEqual(companyPageText("N26", jobs), {
      title: "N26: internships",
      description: "Open internships at N26 in Berlin and Paris: AI and machine learning, software engineering. Check whether you can apply.",
    });
  });
  test("leaves out what isn't known", () => {
    assert.equal(companyPageText("N26", [job({ role_family: "other", cities: [] })]).description, "Open internships at N26. Check whether you can apply.");
  });
  test("a company with nothing open says so", () => {
    assert.deepEqual(companyPageText("N26", []), {
      title: "N26: early-career roles",
      description: "N26 has no open internships, graduate or junior roles right now. See which other companies do.",
    });
  });
});
