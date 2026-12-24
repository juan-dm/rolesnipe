// Tests for lib/account/heard-from.ts. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { HEARD_FROM, isNewAccount } from "../../lib/account/heard-from";

test("an account is new only right after it was made", () => {
  const created_at = "2026-12-25T10:00:00.000Z";
  assert.equal(isNewAccount({ created_at, last_sign_in_at: "2026-12-25T10:00:00.412Z" }), true);
  assert.equal(isNewAccount({ created_at, last_sign_in_at: "2026-12-25T10:05:00Z" }), false);
  assert.equal(isNewAccount({ created_at, last_sign_in_at: "2027-01-08T09:00:00Z" }), false);
  assert.equal(isNewAccount({ created_at }), false);
  assert.equal(isNewAccount({}), false);
});

test("every answer has its own count and its own words", () => {
  assert.equal(new Set(HEARD_FROM.map((answer) => answer.key)).size, HEARD_FROM.length);
  assert.equal(new Set(HEARD_FROM.map((answer) => answer.label)).size, HEARD_FROM.length);
  for (const { key } of HEARD_FROM) assert.match(key, /^heard_[a-z]+$/);
});
