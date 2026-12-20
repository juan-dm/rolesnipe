// Tests for lib/public/saved-counts.ts: a count under 3 is never shown. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { savedLabel, toCountMap } from "../../lib/public/saved-counts";

describe("toCountMap", () => {
  test("keeps counts of 3 or more and drops smaller ones", () => {
    const map = toCountMap([
      { job_id: 1, people: 2 },
      { job_id: 2, people: 3 },
      { job_id: 3, people: 10 },
    ]);
    assert.deepEqual([...map], [[2, 3], [3, 10]]);
  });
  test("ignores malformed rows and non-arrays (an error answer, say)", () => {
    assert.equal(toCountMap(null).size, 0);
    assert.equal(toCountMap({ message: "function not found" }).size, 0);
    assert.equal(toCountMap([{ job_id: "x", people: 5 }, { job_id: 1 }, null]).size, 0);
  });
  test("accepts numbers sent as strings (bigint columns can arrive that way)", () => {
    assert.deepEqual([...toCountMap([{ job_id: "7", people: "4" }])], [[7, 4]]);
  });
});

describe("savedLabel", () => {
  test("shows from 3 up", () => {
    assert.equal(savedLabel(3), "3 people saved this");
    assert.equal(savedLabel(12), "12 people saved this");
  });
  test("shows nothing under 3 or when unknown", () => {
    assert.equal(savedLabel(2), null);
    assert.equal(savedLabel(0), null);
    assert.equal(savedLabel(undefined), null);
  });
});
