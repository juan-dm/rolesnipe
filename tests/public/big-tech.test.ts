// Tests for lib/public/big-tech.ts (links to big employers' student pages). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { BIG_TECH_PROGRAMMES } from "../../lib/public/big-tech";

describe("big tech programmes", () => {
  test("every url is https", () => {
    for (const programme of BIG_TECH_PROGRAMMES) assert.equal(new URL(programme.url).protocol, "https:", programme.name);
  });
  test("slugs are unique", () => {
    const slugs = BIG_TECH_PROGRAMMES.map((programme) => programme.slug);
    assert.equal(new Set(slugs).size, slugs.length);
  });
  test("the big five are there", () => {
    for (const slug of ["google", "amazon", "apple", "meta", "microsoft"]) assert.ok(BIG_TECH_PROGRAMMES.some((p) => p.slug === slug), slug);
  });
});
