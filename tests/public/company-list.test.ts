// The list on /companies. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { listedCompanies } from "../../lib/public/company-list";
import type { PublicJob } from "../../lib/public/jobs";

const job = (company_slug: string, company_name: string) => ({ company_slug, company_name }) as PublicJob;

describe("listedCompanies", () => {
  test("each company once with its number of roles, most first, then A to Z", () => {
    const jobs = [job("zeta", "Zeta"), job("n26", "N26"), job("alan", "alan"), job("n26", "N26"), job("beta", "Beta")];
    assert.deepEqual(listedCompanies(jobs), [
      { slug: "n26", name: "N26", roles: 2 },
      { slug: "alan", name: "alan", roles: 1 },
      { slug: "beta", name: "Beta", roles: 1 },
      { slug: "zeta", name: "Zeta", roles: 1 },
    ]);
  });
  test("no jobs, no companies", () => assert.deepEqual(listedCompanies([]), []));
});
