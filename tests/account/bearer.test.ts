// Tests for lib/account/bearer.ts. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { parseBearerToken } from "../../lib/account/bearer";

describe("parseBearerToken", () => {
  test("returns the token", () => {
    assert.equal(parseBearerToken("Bearer abc.def.ghi"), "abc.def.ghi");
  });
  test("returns null for a missing or wrong header", () => {
    for (const bad of [null, undefined, "", "Bearer", "Bearer ", "abc.def", "Basic abc", "Bearer a b", "bearer abc"]) {
      assert.equal(parseBearerToken(bad), null, String(bad));
    }
  });
  test("returns null for an absurdly long token", () => {
    assert.equal(parseBearerToken(`Bearer ${"a".repeat(5000)}`), null);
  });
});
