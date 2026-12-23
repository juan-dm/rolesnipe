// Tests for the short fact texts shared by cards and the panel (lib/public/job-facts.ts). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { gradText, languagesText, missingText, modeText, payText, visaText, whereText } from "../../lib/public/job-facts";
import type { PublicJob } from "../../lib/public/jobs";

const base = {
  grad_year_min: null, grad_year_max: null, languages_required: [], visa_sponsorship: "not_stated", cities: [], location: null,
  work_mode: "not_stated", salary_min: null, salary_max: null, salary_currency: null, salary_period: null,
} as unknown as PublicJob;
const job = (changes: Partial<PublicJob>): PublicJob => ({ ...base, ...changes });

describe("job facts", () => {
  test("a gap is only \"not stated\" when an AI read the whole posting", () => {
    assert.equal(missingText({ prompt_version: "v3" }), "not stated");
    assert.equal(missingText({ prompt_version: "local-v1" }), "check posting");
  });
  test("nothing stated gives null", () => {
    for (const fn of [gradText, languagesText, visaText, whereText, modeText, payText]) assert.equal(fn(base), null);
  });
  test("stated facts read plainly", () => {
    assert.equal(gradText(job({ grad_year_min: 2026, grad_year_max: 2027 })), "2026–2027");
    assert.equal(languagesText(job({ languages_required: ["en", "de"] })), "English, German");
    assert.equal(visaText(job({ visa_sponsorship: "yes" })), "Sponsors visas");
    assert.equal(visaText(job({ visa_sponsorship: "no" })), "Right to work needed");
    assert.equal(whereText(job({ cities: ["Berlin", "Munich"] })), "Berlin, Munich");
    assert.equal(whereText(job({ location: "Remote, DE" })), "Remote, DE");
    assert.equal(modeText(job({ work_mode: "onsite" })), "On site");
    assert.equal(modeText(job({ work_mode: "hybrid" })), "Hybrid");
    assert.equal(payText(job({ salary_min: 30000, salary_max: 40000, salary_currency: "GBP", salary_period: "year" })), "£30k–£40k a year");
  });
});
