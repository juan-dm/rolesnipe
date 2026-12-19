// Tests for lib/analytics-id.ts: only a plain UUID may be sent to PostHog. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { analyticsId } from "../lib/analytics-id";

describe("analyticsId", () => {
  test("a Supabase user id passes (lower-cased)", () => {
    assert.equal(analyticsId("5514CB13-351E-41D0-A2E5-15C459278408"), "5514cb13-351e-41d0-a2e5-15c459278408");
  });
  test("an email, a name or an empty value is refused", () => {
    assert.equal(analyticsId("juan@example.com"), null);
    assert.equal(analyticsId("Juan Diaz"), null);
    assert.equal(analyticsId(""), null);
    assert.equal(analyticsId(null), null);
    assert.equal(analyticsId(undefined), null);
  });
  test("a UUID with extra text around it is refused", () => {
    assert.equal(analyticsId("5514cb13-351e-41d0-a2e5-15c459278408 juan@example.com"), null);
  });
});
