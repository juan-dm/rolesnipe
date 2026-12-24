import { test } from "node:test";
import assert from "node:assert/strict";
import { localFields } from "../../lib/extract/local";
import { LOCAL_READER, needsProcessing } from "../../lib/extract/process-local";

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
test("years asked for in the description decide when the title leaves the level open", () => {
  const level = (title: string, description: string, seniority: string | null = null) => localFields({ ...job, title, description, seniority }).level;
  assert.equal(level("Product Manager", "- 1–2 years of experience in product"), "junior");
  assert.equal(level("Product Manager", "- 2+ years of experience in product"), "other");
  assert.equal(level("Product Manager", "- 1+ years with robots\n- 5+ years in product management"), "other");
  assert.equal(level("Product Manager", "A great team."), "other");
  assert.equal(level("Founder's Associate", "- 1-3 years of experience in consulting"), "junior");
  assert.equal(level("Sales Associate", "Entry level welcome, 3+ years of experience required"), "other");
  assert.equal(level("Sales Development Representative", "Recent graduates welcome.\nFor 10 or more years, Acme has led the market."), "graduate");
  assert.equal(level("Sales Development Representative", "No experience required.\nYou must be at least 18 years old."), "junior");
  assert.equal(level("Sales Development Representative", "1-2 years experience in sales, ideally selling to our kind of customers"), "junior");
  assert.equal(level("Associate", "Our team has 20+ years of combined experience.\nThis is an entry level role."), "junior");
  assert.equal(level("Sales Associate", "Recent graduates welcome.\n2-4 years of experience"), "other");
  assert.equal(level("Sales Associate", "Recent graduates welcome.\n1-3 years of experience"), "graduate");
  // The title or the board already says it's above junior, or it isn't one job.
  for (const title of ["Senior Product Manager", "Teamleiter Vertrieb", "Teamlead Vertrieb", "Medior Developer", "CTO", "Geschäftsführer", "Software Engineer 2", "Distinguished Engineer", "Head of Data", "Manager, Data", "Initiativbewerbung"]) {
    assert.equal(level(title, "- 1 year of experience"), "other", title);
  }
  assert.equal(level("AI Applied Engineer", "- 1 to 3 years of experience", "Senior"), "other");
  assert.equal(level("Assistant to the CEO", "- 1 year of experience"), "junior");
});
test("avoid overwriting historical or unchanged answers and revisit edited listings", () => {
  const row = { ...job, id: 1, updated_at: "2026-12-20", job_extractions: [] };
  const prior = { ...LOCAL_READER, extracted_at: "2026-12-21" };
  assert.ok(needsProcessing(row, null));
  assert.ok(!needsProcessing({ ...row, job_extractions: [prior] }, null));
  assert.ok(needsProcessing({ ...row, job_extractions: [{ ...prior, prompt_version: "local-v1" }] }, null), "new rules");
  // A crawl may have stamped the job just before this answer and saved it just after.
  assert.ok(needsProcessing({ ...row, updated_at: "2026-12-20T23:30:00Z", job_extractions: [prior] }, null));
  const changed = { ...row, updated_at: "2026-12-22", title: "Senior Engineer" };
  assert.ok(needsProcessing({ ...changed, job_extractions: [prior] }, null));
  assert.ok(!needsProcessing({ ...changed, job_extractions: [{ ...prior, provider: "gemini" }] }, null));
});
test("a title that leaves the level open is read once, and again when the job changes", () => {
  const row = { ...job, title: "Product Manager", id: 1, updated_at: "2026-12-20T10:00:00Z", job_extractions: [] };
  assert.ok(needsProcessing(row, null));
  assert.ok(!needsProcessing(row, "2026-12-20T11:00:00Z"));
  assert.ok(needsProcessing(row, "2026-12-20T09:00:00Z"));
  assert.ok(needsProcessing({ ...row, title: "Product Intern" }, "2026-12-20T11:00:00Z"), "the title tells: always read until it has an answer");
  assert.ok(!needsProcessing({ ...row, title: "Senior Product Manager" }, null));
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
      if (url.searchParams.get("id") === "gt.5") return Response.json([]);
      return Response.json([{ ...job, id: 5, description: "Private listing text", description_hash: "hash",
        updated_at: "2026-01-01", job_extractions: prior }]);
    }
    if (url.pathname.endsWith("/extraction_runs")) {
      if (init.method === "GET") {
        // Only a finished run of the same rules, without an error, counts.
        assert.equal(url.searchParams.get("prompt_version"), `eq.${LOCAL_READER.prompt_version}`);
        assert.deepEqual([url.searchParams.get("error"), url.searchParams.get("finished_at")], ["is.null", "not.is.null"]);
        return Response.json([]);
      }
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
      if (url.searchParams.get("id") === "gt.5") return Response.json([]);
      return Response.json([{ ...job, id: 5, description: null, description_hash: null, updated_at: "2026-01-01", job_extractions: [] }]);
    }
    if (url.pathname.endsWith("/extraction_runs")) {
      if (init.method === "GET") return Response.json([]);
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

test("a run after a finished one reads only the descriptions that changed since", async t => {
  const { createClient } = await import("@supabase/supabase-js");
  const { processLocal } = await import("../../lib/extract/process-local");
  const db = createClient("https://example.org", "test-only", { auth: { persistSession: false } });
  const read: string[] = [];
  const row = { ...job, title: "Product Manager", description: "- 1–2 years of experience", description_hash: "hash", job_extractions: [] };
  const rows = [
    { ...row, id: 1, updated_at: "2026-12-20T08:00:00Z" },
    { ...row, id: 2, updated_at: "2026-12-20T11:30:00Z" }, // within the hour before the last run: read again to be safe
    { ...row, id: 3, updated_at: "2026-12-20T13:00:00Z" },
  ];
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/extraction_runs")) return Response.json([{ started_at: "2026-12-20T12:00:00Z" }]);
    const ids = url.searchParams.get("id");
    if (ids?.startsWith("gt.")) {
      // The first read must not ask for descriptions: that's what this saves.
      assert.ok(!url.searchParams.get("select")?.includes("description"));
      return Response.json(rows.filter(r => r.id > Number(ids.slice(3))).slice(0, 2).map(r => ({ ...r, description: undefined })));
    }
    read.push(ids!);
    return Response.json(rows.filter(r => ids!.includes(String(r.id))));
  });
  assert.deepEqual(await processLocal(db, { dryRun: true }), { open: 3, screened: 2, eligible: 2, expired: 0, written: 0 });
  assert.deepEqual(read, ["in.(2,3)"]);
});
