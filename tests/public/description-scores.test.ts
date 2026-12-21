// Tests for what the description search asks the database (lib/public/description-scores.ts). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { descriptionTerms, fetchDescriptionScores } from "../../lib/public/description-scores";
import { parseQuery } from "../../lib/public/search-rank";
import type { SupabaseClient } from "@supabase/supabase-js";

describe("descriptionTerms", () => {
  test("a plain word asks with its close synonyms, a place or level is not asked", () => {
    const terms = descriptionTerms(parseQuery("gtm intern berlin", ["Berlin"]));
    assert.equal(terms.length, 3);
    assert.match(terms[0], /gtm/);
    assert.match(terms[0], /"go to market"/);
    assert.equal(terms[1], "");
    assert.equal(terms[2], "");
  });
  test("a term stays within the database's length limit", () => {
    for (const term of descriptionTerms(parseQuery("software engineer data machine learning", []))) assert.equal(term.length <= 200, true);
  });
});

describe("fetchDescriptionScores", () => {
  const fake = (result: { data: unknown; error: { message: string } | null }, calls: unknown[] = []) =>
    ({ rpc: (name: string, args: unknown) => (calls.push([name, args]), { abortSignal: async () => result }) }) as unknown as SupabaseClient;

  test("turns rows into per-concept scores", async () => {
    const query = parseQuery("python data", []);
    const calls: unknown[] = [];
    const scores = await fetchDescriptionScores(fake({ data: [{ job_id: 7, term_idx: 2, score: 0.4 }], error: null }, calls), query);
    assert.deepEqual(scores.get(7), [0, 0.4]);
    assert.equal((calls[0] as [string])[0], "search_job_descriptions");
  });
  test("reads the one-row-per-job answer (arrays) too", async () => {
    const scores = await fetchDescriptionScores(fake({ data: [{ job_id: 9, term_idx: [1, 2], score: [0.2, 0.5] }], error: null }), parseQuery("python data", []));
    assert.deepEqual(scores.get(9), [0.2, 0.5]);
  });
  test("asks nothing when every word is a place or level", async () => {
    const calls: unknown[] = [];
    const scores = await fetchDescriptionScores(fake({ data: [], error: null }, calls), parseQuery("intern berlin", ["Berlin"]));
    assert.equal(scores.size, 0);
    assert.equal(calls.length, 0);
  });
  test("a database error gives no scores instead of failing the search", async () => {
    const original = console.error;
    console.error = () => {};
    try {
      const scores = await fetchDescriptionScores(fake({ data: null, error: { message: "boom" } }), parseQuery("python", []));
      assert.equal(scores.size, 0);
    } finally {
      console.error = original;
    }
  });
});
