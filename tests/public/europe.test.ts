// Tests for lib/public/europe.ts: cities from the jobs onto the homepage map. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { mapCities } from "../../lib/public/europe";
import { EUROPE_MAP } from "../../lib/public/europe-map";

const places = { munich: { name: "Munich", x: 10, y: 20 }, london: { name: "London", x: 1, y: 2 } };

describe("mapCities", () => {
  test("skips cities without coordinates and sorts by jobs", () => {
    const out = mapCities(
      [
        { slug: "atlantis", name: "Atlantis", count: 99 },
        { slug: "london", name: "London", count: 5 },
        { slug: "munich", name: "Munich", count: 7 },
      ],
      places,
    );
    assert.deepEqual(out.map((c) => [c.slug, c.count]), [["munich", 7], ["london", 5]]);
  });
  test("adds two spellings of one city together", () => {
    const out = mapCities([{ slug: "munchen", name: "München", count: 3 }, { slug: "munich", name: "Munich", count: 4 }], places);
    assert.equal(out.length, 1);
    assert.equal(out[0].count, 7);
    assert.equal(out[0].name, "Munich");
  });
});

describe("generated map", () => {
  test("has the five countries, and every city sits inside the picture", () => {
    assert.deepEqual(EUROPE_MAP.highlighted.map((c) => c.id).sort(), ["de", "es", "fr", "nl", "uk"]);
    for (const city of Object.values(EUROPE_MAP.cities)) {
      assert.ok(city.x > 0 && city.x < EUROPE_MAP.width && city.y > 0 && city.y < EUROPE_MAP.height, city.name);
    }
  });
});
