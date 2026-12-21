import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { canonicalCitySlug, retiredCitySlugs } from "../../lib/public/cities";
import { citiesOf, citySlug, inCity, type PublicJob } from "../../lib/public/jobs";
import { parseIntent } from "../../lib/public/search-intent";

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
  const cities = [{ slug: "munich", name: "Munich", count: 5 }, { slug: "vienna", name: "Vienna", count: 1 }];
  test("'SWE internship in München' finds Munich", () => {
    const intent = parseIntent("SWE internship in München", cities);
    assert.equal(intent.citySlug, "munich");
    assert.equal(intent.facets.find((f) => f.kind === "city")?.label, "Munich");
    assert.deepEqual(intent.leftover, []);
  });
  test("'junior jobs Wien' finds Vienna", () => {
    assert.equal(parseIntent("junior jobs Wien", cities).citySlug, "vienna");
  });
});
