import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { canonicalCitySlug, retiredCitySlugs } from "../../lib/public/cities";
import { citiesOf, citySlug, inCity, type PublicJob } from "../../lib/public/jobs";
import { parseQuery } from "../../lib/public/search-rank";

const job = (id: number, cities: string[]) => ({ id, cities }) as PublicJob;

describe("city spellings", () => {
  test("München, Munich and Muenchen are one slug", () => {
    assert.equal(citySlug("München"), "munich");
    assert.equal(citySlug("Munich"), "munich");
    assert.equal(citySlug("Muenchen"), "munich");
    assert.equal(canonicalCitySlug("berlin"), "berlin");
  });
  test("citiesOf adds spellings together and uses the usual name", () => {
    const cities = citiesOf([job(1, ["München"]), job(2, ["München"]), job(3, ["Munich"]), job(4, ["Wien"])]);
    assert.deepEqual(cities.map((c) => [c.slug, c.name, c.count]), [["munich", "Munich", 3], ["vienna", "Vienna", 1]]);
  });
  test("inCity finds every spelling", () => {
    assert.equal(inCity([job(1, ["Köln"]), job(2, ["Cologne"]), job(3, ["Berlin"])], "cologne").length, 2);
  });
  test("no alias points to itself or to another alias (redirects can't loop)", () => {
    for (const [from, to] of retiredCitySlugs()) assert.notEqual(from, to);
    const targets = new Set(Object.values(Object.fromEntries(retiredCitySlugs())));
    for (const target of targets) assert.equal(canonicalCitySlug(target), target);
  });
});

describe("search understands other spellings", () => {
  const cities = ["Munich", "Vienna"];
  test("'SWE internship in München' finds Munich", () => {
    const query = parseQuery("SWE internship in München", cities);
    assert.equal(query.concepts.find((c) => c.city)?.city, "munich");
    assert.equal(query.concepts.length, 3);
  });
  test("'junior jobs Wien' finds Vienna", () => {
    assert.equal(parseQuery("junior jobs Wien", cities).concepts.find((c) => c.city)?.city, "vienna");
  });
});
