// Tests for lib/public/home-sections.ts: map dot size, label side, role cards. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { dotRadius, pillSide, roleCards, splitLastWord } from "../../lib/public/home-sections";
import type { PublicJob } from "../../lib/public/jobs";

describe("dotRadius", () => {
  test("the biggest city gets the biggest dot and the smallest never drops below 8", () => {
    assert.equal(dotRadius(75, 75), 16);
    assert.ok(dotRadius(1, 75) >= 8);
    assert.equal(dotRadius(0, 75), 8);
  });
  test("bigger count, bigger dot; bad input stays in range", () => {
    assert.ok(dotRadius(40, 75) > dotRadius(10, 75));
    assert.equal(dotRadius(5, 0), 8);
    assert.equal(dotRadius(200, 75), 16);
  });
});

describe("pillSide", () => {
  test("labels go left of cities in the right half", () => {
    assert.equal(pillSide(100, 480), "right");
    assert.equal(pillSide(400, 480), "left");
  });
});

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
  test("no jobs: zero share, no crash", () => {
    assert.ok(roleCards([]).every((c) => c.count === 0 && c.share === 0));
  });
});
