// Tests for the "can I apply?" check (lib/public/eligibility.ts). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { checkEligibility, formatWindow } from "../../lib/public/eligibility";
import { EMPTY_PROFILE, type Profile } from "../../lib/account/profile";
import type { PublicJob } from "../../lib/public/jobs";

function job(changes: Partial<PublicJob> = {}): PublicJob {
  return {
    id: 1, title: "Intern", url: "https://example.com/1", location: null, countries: ["DE"], posted_at: null,
    first_seen_at: "2026-12-10T10:00:00Z", company_id: 1, company_name: "Acme", company_slug: "acme", company_category: null,
    level: "intern", role_family: "swe", cities: ["Berlin"], work_mode: "not_stated", grad_year_min: null, grad_year_max: null,
    languages_required: [], duration_months: null, start_date: null, visa_sponsorship: "not_stated", student_agreement: "not_stated",
    deadline: null, salary_min: null, salary_max: null, salary_currency: null, salary_period: null, stack: [], ...changes,
  };
}
const profile = (changes: Partial<Profile> = {}): Profile => ({ ...EMPTY_PROFILE, ...changes });
const mark = (v: ReturnType<typeof checkEligibility>, key: string) => v.criteria.find((c) => c.key === key)?.mark;

describe("graduation year", () => {
  test("inside the window is yes, outside is no", () => {
    const j = job({ grad_year_min: 2026, grad_year_max: 2027 });
    assert.equal(mark(checkEligibility(profile({ grad_year: 2027 }), j), "grad_year"), "yes");
    const out = checkEligibility(profile({ grad_year: 2029 }), j);
    assert.equal(mark(out, "grad_year"), "no");
    assert.equal(out.overall, "no");
    assert.equal(out.summary, "You can't apply: graduation year 2029 is outside 2026–2027");
  });
  test("one-sided windows", () => {
    assert.equal(mark(checkEligibility(profile({ grad_year: 2025 }), job({ grad_year_min: 2026 })), "grad_year"), "no");
    assert.equal(mark(checkEligibility(profile({ grad_year: 2030 }), job({ grad_year_min: 2026 })), "grad_year"), "yes");
    assert.equal(mark(checkEligibility(profile({ grad_year: 2030 }), job({ grad_year_max: 2027 })), "grad_year"), "no");
  });
  test("unknown when the job or the profile has no year", () => {
    assert.equal(mark(checkEligibility(profile({ grad_year: 2027 }), job()), "grad_year"), "unknown");
    assert.equal(mark(checkEligibility(profile(), job({ grad_year_min: 2027, grad_year_max: 2027 })), "grad_year"), "unknown");
  });
  test("windows read well", () => {
    assert.equal(formatWindow(2027, 2027), "2027");
    assert.equal(formatWindow(2026, null), "2026 or later");
    assert.equal(formatWindow(null, 2027), "2027 or earlier");
  });
});

describe("languages", () => {
  test("all required spoken is yes, one missing is no, none stated is unknown", () => {
    assert.equal(mark(checkEligibility(profile({ languages: ["en", "de"] }), job({ languages_required: ["de", "en"] })), "languages"), "yes");
    const missing = checkEligibility(profile({ languages: ["en"] }), job({ languages_required: ["en", "de"] }));
    assert.equal(mark(missing, "languages"), "no");
    assert.match(missing.summary, /German is required/);
    assert.equal(mark(checkEligibility(profile({ languages: ["en"] }), job()), "languages"), "unknown");
    assert.equal(mark(checkEligibility(profile(), job({ languages_required: ["en"] })), "languages"), "unknown");
  });
});

describe("country", () => {
  test("only counted when the profile lists countries", () => {
    assert.equal(mark(checkEligibility(profile(), job()), "country"), undefined);
    assert.equal(mark(checkEligibility(profile({ countries: ["GB"] }), job()), "country"), "no");
    assert.equal(mark(checkEligibility(profile({ countries: ["GB", "DE"] }), job()), "country"), "yes");
    assert.equal(mark(checkEligibility(profile({ countries: ["GB"] }), job({ countries: [] })), "country"), "unknown");
  });
});

describe("visa", () => {
  test("never inferred from the profile: a pointer unless the job sponsors", () => {
    assert.equal(mark(checkEligibility(profile(), job()), "visa"), "unknown");
    assert.equal(mark(checkEligibility(profile(), job({ visa_sponsorship: "no" })), "visa"), "unknown");
    const yes = checkEligibility(profile(), job({ visa_sponsorship: "yes" }));
    assert.equal(mark(yes, "visa"), "yes");
    assert.equal(yes.criteria.find((c) => c.key === "visa")?.text, "Sponsors visas.");
  });
});

describe("overall", () => {
  const j = job({ grad_year_min: 2027, grad_year_max: 2027, languages_required: ["en"] });
  test("yes when nothing is no or unknown and year or language is yes", () => {
    const v = checkEligibility(profile({ grad_year: 2027, languages: ["en"] }), j);
    assert.equal(v.overall, "yes");
    assert.equal(v.summary, "You can apply");
  });
  test("unknown when something is unclear and nothing is no", () => {
    const v = checkEligibility(profile({ grad_year: 2027 }), j);
    assert.equal(v.overall, "unknown");
    assert.equal(v.summary, "Unclear");
  });
  test("no beats unknown and yes", () => {
    const v = checkEligibility(profile({ grad_year: 2030, languages: ["en"] }), j);
    assert.equal(v.overall, "no");
  });
  test("a job that states nothing is unclear, never yes", () => {
    assert.equal(checkEligibility(profile({ grad_year: 2027, languages: ["en"] }), job()).overall, "unknown");
  });
  test("a visa line does not stop an otherwise clear yes", () => {
    const v = checkEligibility(profile({ grad_year: 2027, languages: ["en"] }), j);
    assert.equal(mark(v, "visa"), "unknown");
    assert.equal(v.overall, "yes");
  });
  test("several reasons are all listed", () => {
    const v = checkEligibility(profile({ grad_year: 2030, languages: ["fr"], countries: ["GB"] }), job({ grad_year_min: 2027, grad_year_max: 2027, languages_required: ["en"] }));
    assert.match(v.summary, /graduation year 2030.*; English is required; it is in Germany/);
  });
});
