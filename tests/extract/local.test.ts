import { test } from "node:test";
import assert from "node:assert/strict";
import { localFields } from "../../lib/extract/local";
import { needsProcessing } from "../../lib/extract/process-local";

const job = { title: "Software Engineering Intern", location: "London", employment_type: null };
test("explicit signals in all five markets and multilingual locations", () => {
  for (const [title, level, family] of [
    ["Prácticas de datos", "intern", "data"], ["Stage marketing", "intern", "growth_gtm"],
    ["Werkstudent Softwareentwicklung", "intern", "swe"], ["Stagiair Sales", "intern", "growth_gtm"],
    ["New Grad Machine Learning", "graduate", "ai"], ["Junior Product Designer", "junior", "product"],
    ["Graduated Internship", "graduate", "other"], ["Early-stage startup", "other", "other"],
    ["Senior Software Engineer", "other", "swe"], ["Open Application Internship", "other", "other"],
  ]) {
    const fields = localFields({ ...job, title });
    assert.deepEqual([fields.level, fields.role_family], [level, family], title);
  }
  assert.deepEqual(localFields({ ...job, location: "München / Munich / Londres" }).cities.sort(), ["London", "Munich"]);
});
test("a senior word doesn't hide an internship or a job open to juniors", () => {
  const level = (title: string, employment_type: string | null = null) => localFields({ ...job, title, employment_type }).level;
  assert.equal(level("Business Development Intern to the Senior Growth Leadership (m/w/d)", "Internship"), "intern");
  assert.equal(level("Head of Sales Associate (Internship)", "Intern"), "intern");
  assert.equal(level("Turbomachinery Engineer (Junior/Senior)", "FullTime"), "junior");
  // Still senior: running an internship programme isn't an internship.
  assert.equal(level("Senior Manager, Internship Programme", "FullTime"), "other");
  assert.equal(level("Initiativbewerbung", "Internship"), "other");
});
test("avoid guessing from optional requirements and arbitrary dates", () => {
  const result = localFields({ ...job, description: "French preferred. German optional. Fluent in English. Start 2027-01-02." });
  assert.deepEqual(result.languages_required, ["en"]);
  assert.equal(result.deadline, null);
  assert.equal(result.visa_sponsorship, "not_stated");
  assert.equal(localFields({ ...job, description: "Apply by 2026-02-31" }).deadline, null);
});
test("explicit duration, eligibility and closing dates", () => {
  const result = localFields({ ...job, title: "Stage SEO 6 mois", description:
    "Convention de stage obligatoire. No visa sponsorship. Closing date: 23/04/2027" });
  assert.equal(result.duration_months, 6);
  assert.equal(result.deadline, "2027-04-23");
  assert.equal(result.visa_sponsorship, "no");
  assert.equal(result.student_agreement, "required");
});
test("avoid overwriting historical or unchanged answers and revisit edited listings", () => {
  const row = { ...job, id: 1, updated_at: "2026-12-20", job_extractions: [] };
  const prior = { provider: "local", extracted_at: "2026-12-21", prompt_version: "local-v1" };
  assert.ok(needsProcessing(row));
  assert.ok(!needsProcessing({ ...row, job_extractions: [prior] }));
  const changed = { ...row, updated_at: "2026-12-22", title: "Senior Engineer" };
  assert.ok(needsProcessing({ ...changed, job_extractions: [prior] }));
  assert.ok(!needsProcessing({ ...changed, job_extractions: [{ ...prior, provider: "gemini" }] }));
});

test("dry runs, retries and writes use only the expected Supabase operations", async t => {
  const { createClient } = await import("@supabase/supabase-js");
  const { processLocal } = await import("../../lib/extract/process-local");
  const db = createClient("https://example.org", "test-only", { auth: { persistSession: false } });
  let prior: unknown[] = [];
  let runs = 0;
  let writes = 0;
  let finished = 0;
  t.mock.method(globalThis, "fetch", async (input: string, init: RequestInit) => {
    const url = new URL(input);
    assert.equal(url.host, "example.org");
    const body = init.body && JSON.parse(String(init.body));
    if (url.pathname.endsWith("/jobs")) {
      assert.equal(url.searchParams.get("closed_at"), "is.null");
      if (url.searchParams.get("offset") === "1") return Response.json([]);
      return Response.json([{ ...job, id: 5, description: "Private listing text", description_hash: "hash",
        updated_at: "2026-01-01", job_extractions: prior }]);
    }
    if (url.pathname.endsWith("/extraction_runs")) {
      if (init.method === "PATCH") {
        finished++;
        assert.equal(body.jobs_done, 1);
        return new Response(null, { status: 204 });
      }
      runs++;
      return runs === 1 ? Response.json({ id: 4 }) : Response.json({ code: "23505" }, { status: 409 });
    }
    assert.ok(url.pathname.endsWith("/job_extractions"));
    assert.equal(body[0].level, "intern");
    assert.equal(body[0].run_id, 4);
    assert.equal(body[0].provider, "local");
    assert.ok(!String(init.body).includes("Private listing text"));
    prior = body;
    writes++;
    return new Response(null, { status: 201 });
  });
  assert.equal((await processLocal(db, { dryRun: true })).eligible, 1);
  assert.equal(runs, 0);
  const options = { dryRun: false, executionId: "test-run" };
  assert.equal((await processLocal(db, options)).written, 1);
  assert.equal((await processLocal(db, options)).written, 0);
  assert.deepEqual([writes, finished], [1, 1]);
});

test("a failed write keeps its reason in the run's row", async t => {
  const { createClient } = await import("@supabase/supabase-js");
  const { processLocal } = await import("../../lib/extract/process-local");
  const db = createClient("https://example.org", "test-only", { auth: { persistSession: false } });
  let logged: { error: string; jobs_done: number; jobs_failed: number } | undefined;
  t.mock.method(globalThis, "fetch", async (input: string, init: RequestInit) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/jobs")) {
      if (url.searchParams.get("offset") === "1") return Response.json([]);
      return Response.json([{ ...job, id: 5, description: null, description_hash: null, updated_at: "2026-01-01", job_extractions: [] }]);
    }
    if (url.pathname.endsWith("/extraction_runs")) {
      if (init.method !== "PATCH") return Response.json({ id: 4 });
      logged = JSON.parse(String(init.body));
      return new Response(null, { status: 204 });
    }
    return Response.json({ code: "23514", message: "violates check constraint" }, { status: 400 });
  });
  await assert.rejects(processLocal(db, { dryRun: false, executionId: "x" }), /check constraint/);
  assert.match(logged?.error ?? "", /saving local results: violates check constraint/);
  assert.deepEqual([logged?.jobs_done, logged?.jobs_failed], [0, 1]);
});
