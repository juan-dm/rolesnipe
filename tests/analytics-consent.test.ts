// Tests for lib/analytics-consent.ts: analytics is on unless explicitly switched off. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { analyticsAllowed } from "../lib/analytics-consent";

describe("analyticsAllowed", () => {
  test("on by default: no user, no metadata, or no setting", () => {
    assert.equal(analyticsAllowed(null), true);
    assert.equal(analyticsAllowed(undefined), true);
    assert.equal(analyticsAllowed({}), true);
    assert.equal(analyticsAllowed({ user_metadata: null }), true);
    assert.equal(analyticsAllowed({ user_metadata: { full_name: "x" } }), true);
  });
  test("explicit true stays on", () => {
    assert.equal(analyticsAllowed({ user_metadata: { analytics_allowed: true } }), true);
  });
  test("only an explicit false turns it off", () => {
    assert.equal(analyticsAllowed({ user_metadata: { analytics_allowed: false } }), false);
    assert.equal(analyticsAllowed({ user_metadata: { analytics_allowed: "false" } }), true);
  });
});
