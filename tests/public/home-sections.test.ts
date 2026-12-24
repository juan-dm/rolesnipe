// Tests for lib/public/home-sections.ts: map dot size, label side, role cards. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { roleCards, splitLastWord, techFirstCards } from "../../lib/public/home-sections";
import type { PublicJob } from "../../lib/public/jobs";

describe("splitLastWord", () => {
  test("splits off the last word", () => {
    assert.deepEqual(splitLastWord("AI and machine learning"), ["AI and machine ", "learning"]);
    assert.deepEqual(splitLastWord("Data"), ["", "Data"]);
  });
});

function job(id: number, family: string, cities: string[]): PublicJob {
  return { id, level: "intern", role_family: family, cities, countries: ["de"] } as unknown as PublicJob;
}

describe("roleCards", () => {
  test("counts per role, share of the total, top cities", () => {
    const cards = roleCards(
      [job(1, "swe", ["Berlin"]), job(2, "swe", ["Berlin"]), job(3, "swe", ["Munich"]), job(4, "data", ["Berlin"])],
      1,
    );
    const swe = cards.find((c) => c.role.family === "swe");
    assert.equal(swe?.count, 3);
    assert.equal(swe?.share, 0.75);
    assert.deepEqual(swe?.cities.map((c) => c.name), ["Berlin"]);
    assert.equal(cards.length, 6);
    assert.equal(cards.find((c) => c.role.family === "ai")?.count, 0);
  });
  test("tech first: five tech cards with shares of the tech roles, growth apart", () => {
    const { tech, growth } = techFirstCards([job(1, "swe", []), job(2, "data", []), job(3, "growth_gtm", []), job(4, "growth_gtm", []), job(5, "other", [])]);
    assert.deepEqual(tech.map((c) => c.role.family), ["swe", "ai", "data", "product", "fde_solutions"]);
    assert.equal(tech[0].share, 0.5);
    assert.deepEqual(growth.map((c) => [c.role.family, c.count]), [["growth_gtm", 2]]);
  });
  test("no jobs: zero share, no crash", () => {
    assert.ok(roleCards([]).every((c) => c.count === 0 && c.share === 0));
  });
});
