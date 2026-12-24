// Tests for lib/public/list-address.ts (filters → shareable address). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { NO_FILTERS, parseFilters, roleBySlug } from "../../lib/public/jobs";
import { filtersToQuery, jobsAddress, listAddress, parseListFilters, searchListAddress } from "../../lib/public/list-address";
import { openingAddress, resultWindow, runSearch, sortChoice } from "../../lib/public/search";

describe("list address", () => {
  test("no filters, no query", () => {
    assert.equal(filtersToQuery(NO_FILTERS), "");
    assert.equal(listAddress(NO_FILTERS), "/list");
  });
  test("role and city come first, then filters", () => {
    const filters = parseFilters({ year: "2027", lang: ["en", "de"], visa: "1", sort: "newest", level: "intern", mode: "remote" });
    assert.equal(
      listAddress(filters, { role: "data", city: "london" }),
      "/list?role=data&city=london&level=intern&year=2027&lang=en&lang=de&mode=remote&visa=1&sort=newest",
    );
  });
  test("round trip: parsing the query gives the same filters", () => {
    const filters = parseFilters({ year: "2028", lang: "fr", level: ["graduate", "junior"] });
    const params = new URLSearchParams(filtersToQuery(filters));
    const back = parseFilters({ year: params.get("year") ?? undefined, lang: params.getAll("lang"), level: params.getAll("level") });
    assert.deepEqual(back, filters);
  });
});

describe("list address: role, country, city, closes", () => {
  test("new filters are written and round trip", () => {
    const filters = parseFilters({ role: ["ai", "data"], country: "GB", city: "london", closes: "7" });
    assert.equal(filtersToQuery(filters), "role=ai&role=data&country=GB&city=london&closes=7");
  });
  test("the group is written and round trips", () => {
    const filters = parseFilters({ group: "tech", level: "intern" });
    assert.equal(filtersToQuery(filters), "level=intern&group=tech");
    assert.equal(parseFilters({ group: "everything" }).group, null);
  });
  test("when the path fixes role and city, their params stay the slugs", () => {
    const filters = parseFilters({ role: "ai", city: "london", country: "GB" });
    assert.equal(listAddress(filters, { role: "data", city: "paris" }), "/list?role=data&city=paris&country=GB");
  });
});

function readAddress(href: string) {
  const { pathname, searchParams } = new URL(href, "https://example.org");
  const raw: Record<string, string[]> = {};
  for (const key of searchParams.keys()) raw[key] = searchParams.getAll(key);
  return { pathname, raw };
}

describe("Send this list", () => {
  const choices = { level: ["intern", "graduate"], lang: ["en", "de"], sort: "newest", visa: "1", year: "2027" };
  const unrelated = { saved: "123", profile: "private", job: "45" };

  test("role and city stay in the path, even with conflicting query fields", () => {
    const path = "/jobs/software-engineering/london";
    const filters = parseListFilters({ ...choices, role: "ai", city: "paris", group: "growth", ...unrelated }, ["role", "city"]);
    const { pathname, raw } = readAddress(jobsAddress(path, filters));
    assert.equal(pathname, path);
    assert.deepEqual(parseListFilters(raw, ["role", "city"]), parseFilters(choices));
    assert.deepEqual(Object.keys(raw).sort(), Object.keys(choices).sort());
  });

  test("company keeps multiple role and city filters on its own page", () => {
    const path = "/companies/example";
    const filters = parseListFilters({ ...choices, role: ["swe", "data"], city: ["london", "paris"], group: "growth" }, []);
    const { pathname, raw } = readAddress(jobsAddress(path, filters));
    assert.equal(pathname, path);
    assert.deepEqual(parseListFilters(raw, []), filters);
    assert.equal(raw.group, undefined);
  });

  test("/list keeps the role slug and city separate from the filters", () => {
    const where = { role: "software-engineering", city: "london" };
    const filters = parseListFilters({ ...where, ...choices }, ["role", "city"]);
    const { pathname, raw } = readAddress(jobsAddress("/list", filters, where));
    assert.equal(pathname, "/list");
    assert.equal(roleBySlug(raw.role[0])?.family, "swe");
    assert.equal(raw.city[0], where.city);
    assert.deepEqual(parseListFilters(raw, ["role", "city"]), filters);
  });

  for (const [name, params] of Object.entries({
    "default tech": {},
    "all groups with only an open job": { job: "45" },
    "best match": { q: "C++ & data", group: "tech", role: ["swe", "data"] },
    "explicit deadline": { ...choices, ...unrelated, q: "sales in Köln", group: "growth", sort: "deadline" },
    "newest and next page": { ...choices, q: "data", city: ["paris", "london"], limit: "60", page: "2" },
  })) {
    test(`search keeps ${name} without sharing selected or personal details`, () => {
      const raw = openingAddress(params);
      const result = runSearch([], raw, "2026-12-25");
      const { page, keepLimit } = resultWindow(raw, 700);
      const href = searchListAddress(result, sortChoice(raw).chosen, { page, limit: keepLimit });
      const back = readAddress(href);
      assert.equal(back.pathname, "/search");
      for (const key of Object.keys(unrelated)) assert.equal(back.raw[key], undefined);
      const reopened = openingAddress(back.raw);
      const shared = runSearch([], reopened, "2026-12-25");
      assert.deepEqual(shared.addressFilters, result.addressFilters);
      assert.equal(shared.q, result.q);
      assert.deepEqual(sortChoice(reopened), sortChoice(raw));
      assert.deepEqual(resultWindow(reopened, 700), resultWindow(raw, 700));
    });
  }
});
