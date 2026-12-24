/**
 * Checks that Row Level Security keeps each user's rows private.
 * Rerun it after ANY change to the policies or grants on `profiles` or
 * `saved_jobs` (supabase/migrations/20261219200000_create_user_tables.sql) or
 * `privacy_requests` (20261222223000_privacy_requests.sql), which holds
 * reply addresses and is for the server only. Also after changing `active_weeks`
 * (20261224010000_active_weeks.sql), which nobody may read from the website,
 * or `followed_companies` (20261225010000_followed_companies.sql).
 *
 * Run: npm run rls-check
 *
 * What it does:
 *   1. Makes two throwaway users with the admin API (secret key).
 *   2. Signs in as each one through the public key, the same path the website
 *      uses, and writes one profile and one saved job each.
 *   3. As user A, tries to read, insert, update, delete and re-assign user B's
 *      rows; checks a signed-out visitor can't read anything.
 *   4. Always (even if a check throws) deletes exactly the two users it made,
 *      by id. Their rows go with them (`on delete cascade`), and it checks that.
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
// ".invalid" can never be a real address, so nothing is ever emailed.
const EMAIL_A = `rls-test-a-${run}@example.invalid`;
const EMAIL_B = `rls-test-b-${run}@example.invalid`;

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

async function makeUser(admin: SupabaseClient, email: string): Promise<{ id: string; password: string }> {
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`could not create ${email}: ${error?.message}`);
  return { id: data.user.id, password };
}

async function signIn(email: string, password: string): Promise<SupabaseClient> {
  const client = browserClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`could not sign in ${email}: ${error.message}`);
  return client;
}

async function main() {
  refuseAtNight("rls-check");
  loadEnvFile(".env.local");
  const admin = createAdminClient();
  const createdIds: string[] = [];
  let failed = false;

  try {
    const a = await makeUser(admin, EMAIL_A);
    createdIds.push(a.id);
    const b = await makeUser(admin, EMAIL_B);
    createdIds.push(b.id);
    console.log(`Made two test users: ${a.id} (A) and ${b.id} (B)`);

    const asA = await signIn(EMAIL_A, a.password);
    const asB = await signIn(EMAIL_B, b.password);
    const signedOut = browserClient();

    // Each user writes their own rows.
    const profileB = await asB.from("profiles").insert({ user_id: b.id, grad_year: 2027, languages: ["en"] });
    check("B can create their own profile", profileB.error === null);
    const jobB = await asB
      .from("saved_jobs")
      .insert({ user_id: b.id, title: "B job", company_name: "B Co", apply_url: "https://example.com/b" })
      .select("id")
      .single();
    check("B can save a job", jobB.error === null && jobB.data !== null);
    const profileA = await asA.from("profiles").insert({ user_id: a.id, grad_year: 2028 });
    check("A can create their own profile", profileA.error === null);
    const jobA = await asA
      .from("saved_jobs")
      .insert({ user_id: a.id, title: "A job", company_name: "A Co", apply_url: "https://example.com/a" })
      .select("id")
      .single();
    check("A can save a job", jobA.error === null && jobA.data !== null);

    // A reads: only A's rows come back.
    const readProfiles = await asA.from("profiles").select("user_id");
    check("A sees only their own profile", readProfiles.error === null && readProfiles.data?.length === 1 && readProfiles.data[0].user_id === a.id);
    const readJobs = await asA.from("saved_jobs").select("user_id");
    check("A sees only their own saved jobs", readJobs.error === null && readJobs.data?.length === 1 && readJobs.data[0].user_id === a.id);
    const peek = await asA.from("saved_jobs").select("id").eq("user_id", b.id);
    check("A asking for B's saved jobs by id gets nothing", peek.error === null && peek.data?.length === 0);

    // A writes as B: refused or no effect.
    const asBInsert = await asA.from("saved_jobs").insert({ user_id: b.id, title: "x", company_name: "x", apply_url: "https://x.example.com" });
    check("A can't insert a saved job as B (row level security, 42501)", asBInsert.error?.code === "42501");
    const asBProfile = await asA.from("profiles").insert({ user_id: b.id });
    check("A can't insert a profile as B (row level security, 42501)", asBProfile.error?.code === "42501");
    const upd = await asA.from("saved_jobs").update({ status: "offer" }).eq("user_id", b.id).select("id");
    check("A can't update B's saved job", upd.error === null && upd.data?.length === 0);
    const updProfile = await asA.from("profiles").update({ grad_year: 2035 }).eq("user_id", b.id).select("user_id");
    check("A can't update B's profile", updProfile.error === null && updProfile.data?.length === 0);
    const del = await asA.from("saved_jobs").delete().eq("user_id", b.id).select("id");
    check("A can't delete B's saved job", del.error === null && del.data?.length === 0);
    const delProfile = await asA.from("profiles").delete().eq("user_id", b.id).select("user_id");
    check("A can't delete B's profile", delProfile.error === null && delProfile.data?.length === 0);

    // A can't hand their own rows to B. These pass because `user_id` has no update
    // grant (the grant layer); the policies' `with check` is a second lock behind it.
    const give = await asA.from("saved_jobs").update({ user_id: b.id }).eq("user_id", a.id).select("id");
    check("A can't give their saved job to B", give.error !== null || give.data?.length === 0);
    const giveProfile = await asA.from("profiles").update({ user_id: b.id }).eq("user_id", a.id).select("user_id");
    check("A can't give their profile to B", giveProfile.error !== null || giveProfile.data?.length === 0);

    // The table's own rules.
    const badUrl = await asA.from("saved_jobs").insert({ user_id: a.id, title: "x", company_name: "x", apply_url: "javascript:alert(1)" });
    check("a javascript: apply link is refused (check constraint, 23514)", badUrl.error?.code === "23514");
    const badYear = await asA.from("profiles").update({ grad_year: 1999 }).eq("user_id", a.id);
    check("a grad year of 1999 is refused (check constraint, 23514)", badYear.error?.code === "23514");
    const ownUpdate = await asA.from("saved_jobs").update({ status: "applied", notes: "note" }).eq("user_id", a.id).select("id");
    check("A can update their own saved job", ownUpdate.error === null && ownUpdate.data?.length === 1);

    // Signed-out visitor.
    const anonProfiles = await signedOut.from("profiles").select("user_id");
    check("signed out can't read profiles", anonProfiles.error !== null || anonProfiles.data?.length === 0);
    const anonJobs = await signedOut.from("saved_jobs").select("id");
    check("signed out can't read saved jobs", anonJobs.error !== null || anonJobs.data?.length === 0);
    const anonInsert = await signedOut.from("saved_jobs").insert({ user_id: a.id, title: "x", company_name: "x", apply_url: "https://x.example.com" });
    check("signed out can't insert (permission denied, 42501)", anonInsert.error?.code === "42501");

    // Privacy requests: only the server's secret key may touch them.
    for (const [who, client] of [["signed out", signedOut], ["A", asA]] as const) {
      const read = await client.from("privacy_requests").select("user_id");
      check(`${who} can't read privacy requests (permission denied, 42501)`, read.error?.code === "42501");
      const write = await client.from("privacy_requests").insert({ user_id: a.id, request_type: "contact", reply_email: EMAIL_A });
      check(`${who} can't write privacy requests (permission denied, 42501)`, write.error?.code === "42501");
    }

    // Active weeks: a signed-in person can only mark this week, as themselves, and read nothing.
    const noTable = (await admin.from("active_weeks").select("week").limit(1)).error;
    if (noTable?.code === "PGRST205") console.log("SKIP  active weeks: the table isn't there yet (roadmap, A31)");
    else {
      for (let visit = 0; visit < 2; visit++) check(`A can mark this week (visit ${visit + 1})`, (await asA.rpc("mark_active_week")).error === null);
      const marked = await admin.from("active_weeks").select("user_id, week").in("user_id", [a.id, b.id]);
      check("two visits make one row, and only for A", marked.data?.length === 1 && marked.data[0].user_id === a.id);
      const anonMark = await signedOut.rpc("mark_active_week");
      check("signed out can't mark a week (permission denied, 42501)", anonMark.error?.code === "42501");
      const wipe = await asA.rpc("delete_old_active_weeks");
      check("A can't run the clean-up (permission denied, 42501)", wipe.error?.code === "42501");
      for (const [who, client] of [["signed out", signedOut], ["A", asA]] as const) {
        const read = await client.from("active_weeks").select("week");
        check(`${who} can't read active weeks (permission denied, 42501)`, read.error?.code === "42501");
        const write = await client.from("active_weeks").insert({ user_id: b.id, week: "2026-12-21" });
        check(`${who} can't write active weeks (permission denied, 42501)`, write.error?.code === "42501");
      }
    }

    // Followed companies: each person reads, adds and removes only their own.
    const noFollows = (await admin.from("followed_companies").select("company_id").limit(1)).error;
    if (noFollows?.code === "PGRST205") console.log("SKIP  followed companies: the table isn't there yet (roadmap, B17)");
    else {
      const some = await admin.from("companies").select("id").order("id").limit(2);
      const [one, two] = (some.data ?? []).map((row) => row.id as number);
      check("B can follow a company", (await asB.from("followed_companies").insert({ user_id: b.id, company_id: one })).error === null);
      check("A can follow a company", (await asA.from("followed_companies").insert({ user_id: a.id, company_id: one })).error === null);
      const mine = await asA.from("followed_companies").select("user_id");
      check("A sees only their own follows", mine.data?.length === 1 && mine.data[0].user_id === a.id);
      const asOther = await asA.from("followed_companies").insert({ user_id: b.id, company_id: two });
      check("A can't follow as B (row level security, 42501)", asOther.error?.code === "42501");
      const change = await asA.from("followed_companies").update({ user_id: b.id }).eq("user_id", a.id);
      check("A can't hand a follow to B (permission denied, 42501)", change.error?.code === "42501");
      await asA.from("followed_companies").delete().eq("user_id", b.id);
      const left = await admin.from("followed_companies").select("company_id").eq("user_id", b.id);
      check("A can't remove B's follow", left.data?.length === 1);
      const own = await asA.from("followed_companies").delete().eq("company_id", one).select("company_id");
      check("A can unfollow", own.error === null && own.data?.length === 1);
      const anonRead = await signedOut.from("followed_companies").select("company_id");
      check("signed out can't read follows (permission denied, 42501)", anonRead.error?.code === "42501");
      const anonWrite = await signedOut.from("followed_companies").insert({ user_id: a.id, company_id: one });
      check("signed out can't follow (permission denied, 42501)", anonWrite.error?.code === "42501");
    }

    // B's rows survived all of the above, checked with the admin client.
    const bProfileLeft = await admin.from("profiles").select("grad_year").eq("user_id", b.id).single();
    check("B's profile is unchanged", bProfileLeft.data?.grad_year === 2027);
    const bJobLeft = await admin.from("saved_jobs").select("status, title").eq("user_id", b.id);
    check("B's saved job is unchanged", bJobLeft.data?.length === 1 && bJobLeft.data[0].status === "saved" && bJobLeft.data[0].title === "B job");
  } catch (error) {
    failed = true;
    console.error(`ERROR  ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    // Delete exactly the users this run made, by id, whatever happened above.
    for (const id of createdIds) {
      // One try/catch per user, so a network error on the first can't skip the second.
      try {
        const { error } = await admin.auth.admin.deleteUser(id);
        console.log(error ? `CLEANUP FAILED for ${id}: ${error.message}` : `Deleted test user ${id}`);
        if (error) failed = true;
      } catch (error) {
        console.log(`CLEANUP FAILED for ${id}: ${error instanceof Error ? error.message : String(error)}`);
        failed = true;
      }
    }
    if (createdIds.length > 0) {
      const leftProfiles = await admin.from("profiles").select("user_id").in("user_id", createdIds);
      const leftJobs = await admin.from("saved_jobs").select("id").in("user_id", createdIds);
      check("cleanup: no test profiles left", leftProfiles.error === null && leftProfiles.data?.length === 0);
      check("cleanup: no test saved jobs left", leftJobs.error === null && leftJobs.data?.length === 0);
      const leftWeeks = await admin.from("active_weeks").select("week").in("user_id", createdIds);
      if (!leftWeeks.error) check("cleanup: no active weeks left", leftWeeks.data.length === 0);
      const leftFollows = await admin.from("followed_companies").select("company_id").in("user_id", createdIds);
      if (!leftFollows.error) check("cleanup: no follows left", leftFollows.data.length === 0);
    }
  }

  const failures = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failures.length} of ${results.length} checks passed.`);
  if (failed || failures.length > 0 || results.length === 0) process.exit(1);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
