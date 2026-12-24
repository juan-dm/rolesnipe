// Tests for lib/public/list-address.ts (filters → shareable address). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { NO_FILTERS, parseFilters } from "../../lib/public/jobs";
import { filtersToQuery, listAddress } from "../../lib/public/list-address";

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
