/**
 * Checks "N people saved this" (supabase/migrations/20261221120000_saved_counts.sql):
 * counts show from 3 savers up, never below, and never say who saved.
 * Rerun it after ANY change to `saved_counts` or to the grants on `saved_jobs`.
 *
 * Run: npm run saved-counts-check
 *
 * What it does (same method as rls-check.ts):
 *   1. Makes three throwaway users with the admin API (secret key).
 *   2. All three save job X; two of them also save job Y.
 *   3. As a signed-out visitor (public key), asks saved_counts for X and Y:
 *      X must come back with 3, Y must not appear at all, and each row may
 *      hold only the keys `job_id` and `people`.
 *   4. Checks the visitor still can't read saved_jobs, that asking for more
 *      than 200 ids returns nothing, and that when one user unsaves X the
 *      count disappears (2 is under the line).
 *   5. Always deletes exactly the three users it made, by id, and checks their
 *      saved rows went with them.
 *
 * Exit code 0 only if every check passed and the cleanup worked.
 * Needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and
 * SUPABASE_SECRET_KEY in .env.local. Passwords are random and never printed.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireEnv } from "../lib/env";
import { refuseAtNight } from "../lib/night-guard.mjs";
import { createAdminClient } from "../lib/supabase-admin";

const run = randomUUID().slice(0, 8);
const results: { name: string; ok: boolean }[] = [];
function check(name: string, ok: boolean) {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
}

function browserClient(): SupabaseClient {
  return createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function makeUser(admin: SupabaseClient, email: string) {
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`could not create ${email}: ${error?.message}`);
  return { id: data.user.id, email, password };
}

async function signIn(email: string, password: string): Promise<SupabaseClient> {
  const client = browserClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`could not sign in ${email}: ${error.message}`);
  return client;
}

async function main() {
  refuseAtNight("saved-counts-check");
  loadEnvFile(".env.local");
  const admin = createAdminClient();
  const createdIds: string[] = [];
  let failed = false;

  try {
    // Two real open jobs to save (any two ids in the jobs table will do).
    const { data: jobs, error: jobsError } = await admin.from("jobs").select("id").order("id").limit(2);
    if (jobsError || !jobs || jobs.length < 2) throw new Error("need two rows in jobs");
    const [X, Y] = [jobs[0].id as number, jobs[1].id as number];

    const users: { id: string; email: string; password: string }[] = [];
    for (const letter of ["a", "b", "c"]) {
      // ".invalid" can never be a real address, so nothing is ever emailed.
      const user = await makeUser(admin, `counts-test-${letter}-${run}@example.invalid`);
      createdIds.push(user.id);
      users.push(user);
    }
    console.log(`Made three test users: ${createdIds.join(", ")}`);
    const clients = await Promise.all(users.map((u) => signIn(u.email, u.password)));

    const save = (client: SupabaseClient, userId: string, jobId: number) =>
      client.from("saved_jobs").insert({ user_id: userId, job_id: jobId, title: "SECRET-TITLE", company_name: "Co", apply_url: "https://example.com/x" });

    for (let i = 0; i < 3; i++) check(`user ${i + 1} saves job X`, (await save(clients[i], users[i].id, X)).error === null);
    for (let i = 0; i < 2; i++) check(`user ${i + 1} saves job Y`, (await save(clients[i], users[i].id, Y)).error === null);

    const visitor = browserClient();
    const counts = await visitor.rpc("saved_counts", { job_ids: [X, Y] });
    check("a signed-out visitor can call saved_counts", counts.error === null);
    const rows = (counts.data ?? []) as Record<string, unknown>[];
    const rowX = rows.find((r) => Number(r.job_id) === X);
    check("job X (3 savers) comes back with 3", Number(rowX?.people) === 3);
    check("job Y (2 savers) does not appear at all", !rows.some((r) => Number(r.job_id) === Y));
    check("every row holds only job_id and people", rows.every((r) => Object.keys(r).sort().join() === "job_id,people"));
    check("nothing in the answer names a user or a saved title", !/SECRET-TITLE|user_id|email/.test(JSON.stringify(counts.data)));

    const direct = await visitor.from("saved_jobs").select("id");
    check("a signed-out visitor still can't read saved_jobs", direct.error !== null || (direct.data ?? []).length === 0);
    const asUser = await clients[0].from("saved_jobs").select("user_id");
    check("a signed-in user's direct read still shows only their own rows", (asUser.data ?? []).every((r) => r.user_id === users[0].id));

    const tooMany = await visitor.rpc("saved_counts", { job_ids: Array.from({ length: 201 }, (_, i) => X + i) });
    check("more than 200 ids returns nothing", tooMany.error === null && (tooMany.data ?? []).length === 0);

    // One user unsaves X: 2 savers is under the line, so the count must disappear.
    const removed = await clients[2].from("saved_jobs").delete().eq("user_id", users[2].id).eq("job_id", X);
    check("user 3 unsaves job X", removed.error === null);
    const after = await visitor.rpc("saved_counts", { job_ids: [X, Y] });
    check("with 2 savers left, X no longer appears", after.error === null && (after.data ?? []).length === 0);
  } catch (error) {
    failed = true;
    console.error("ERROR", error instanceof Error ? error.message : error);
  } finally {
    // Delete exactly the users this run made, even if a check threw.
    for (const id of createdIds) {
      const { error } = await admin.auth.admin.deleteUser(id);
      check(`cleanup: deleted test user ${id}`, error === null);
    }
    if (createdIds.length > 0) {
      const left = await admin.from("saved_jobs").select("id", { count: "exact", head: true }).in("user_id", createdIds);
      check("cleanup: their saved rows went with them", left.error === null && left.count === 0);
    }
  }

  const bad = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - bad} of ${results.length} passed`);
  process.exit(failed || bad > 0 ? 1 : 0);
}

void main();
