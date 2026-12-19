// Tests for lib/safe-redirect.ts. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../../lib/safe-redirect";

describe("safeNextPath", () => {
  test("keeps paths on our own site, with query and fragment", () => {
    assert.equal(safeNextPath("/saved"), "/saved");
    assert.equal(safeNextPath("/jobs/data/london?year=2027#top"), "/jobs/data/london?year=2027#top");
  });
  test("falls back to / for nothing", () => {
    assert.equal(safeNextPath(null), "/");
    assert.equal(safeNextPath(undefined), "/");
    assert.equal(safeNextPath(""), "/");
  });
  test("rejects other sites and schemes", () => {
    for (const bad of ["//evil.test", "///evil.test", "https://evil.test", "http://evil.test/x", "javascript:alert(1)", "data:text/html,x", "evil.test", "saved"]) {
      assert.equal(safeNextPath(bad), "/", bad);
    }
  });
  test("rejects backslashes and control characters", () => {
    for (const bad of ["/\\evil.test", "/\\/evil.test", "\\\\evil.test", "/\t/evil.test", "/\n/evil.test", "/a\u0000b"]) {
      assert.equal(safeNextPath(bad), "/", JSON.stringify(bad));
    }
  });
});
