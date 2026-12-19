// Tests for lib/account/profile.ts (profile → filter address). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_PROFILE, profileFilterQuery, profileListAddress, profileRoleSlug } from "../../lib/account/profile";

describe("profile → filters", () => {
  test("empty profile gives no filters", () => {
    assert.equal(profileFilterQuery(EMPTY_PROFILE), "");
    assert.equal(profileListAddress(EMPTY_PROFILE), "/list");
  });
  test("year and languages use the filter names (year, lang)", () => {
    const profile = { ...EMPTY_PROFILE, grad_year: 2027, languages: ["en", "de"] };
    assert.equal(profileFilterQuery(profile), "year=2027&lang=en&lang=de");
  });
  test("one role family becomes a role slug; several or none do not", () => {
    assert.equal(profileRoleSlug({ ...EMPTY_PROFILE, role_families: ["data"] }), "data");
    assert.equal(profileRoleSlug({ ...EMPTY_PROFILE, role_families: ["data", "ai"] }), null);
    assert.equal(profileRoleSlug({ ...EMPTY_PROFILE, role_families: ["other"] }), null);
    assert.equal(profileRoleSlug(EMPTY_PROFILE), null);
  });
  test("list address combines them", () => {
    const profile = { grad_year: 2028, languages: ["es"], countries: ["ES"], role_families: ["ai"] };
    assert.equal(profileListAddress(profile), "/list?year=2028&lang=es&role=ai-machine-learning");
  });
});
