// Checks the live schedules and the privacy inbox. Read-only: prints one line when all is well, or what is wrong.
import { loadEnvFile } from "node:process";
import { READERS } from "../lib/crawler/readers";
import { readAll, throwIf } from "../lib/crawler/store";
import { healthProblems } from "../lib/health";
import { createAdminClient } from "../lib/supabase-admin";

type Run = { trigger: string; started_at: string; finished_at: string | null; error: string | null; provider?: string; jobs_done?: number };
type Board = { name: string; ats: string; ats_board_id: string | null; crawl_state: { crawled_at: string | null } | { crawled_at: string | null }[] | null };

const HOUR = 3_600_000;

async function main() {
  loadEnvFile(".env.local");
  const db = createAdminClient();
  const now = Date.now();
  const since = new Date(now - 24 * HOUR).toISOString();

  const [crawls, reads, lastCrawl, lastClassify, boards, privacy] = await Promise.all([
    readAll<Run>("reading crawl runs", (a, b) => db.from("crawl_runs").select("trigger,started_at,finished_at,error").gte("started_at", since).order("id").range(a, b)),
    readAll<Run>("reading classify runs", (a, b) => db.from("extraction_runs").select("provider,trigger,started_at,finished_at,error,jobs_done").gte("started_at", since).order("id").range(a, b)),
    db.from("crawl_runs").select("started_at").eq("trigger", "schedule").order("started_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("extraction_runs").select("started_at").eq("trigger", "schedule").eq("provider", "local").order("started_at", { ascending: false }).limit(1).maybeSingle(),
    readAll<Board>("reading boards", (a, b) => db.from("companies").select("name,ats,ats_board_id,crawl_state(crawled_at)").not("board_verified_at", "is", null).order("id").range(a, b)),
    db.from("privacy_requests").select("*", { count: "exact", head: true }),
  ]);
  throwIf(lastCrawl.error, "reading the last crawl");
  throwIf(lastClassify.error, "reading the last classify run");
  throwIf(privacy.error, "counting privacy requests");
  if (privacy.count === null) throw new Error("counting privacy requests: no count came back");

  // Failed: ended with an error, or never finished.
  const failed = (r: Run) => r.error !== null || (r.finished_at === null && now - Date.parse(r.started_at) > 10 * 60_000);
  const crawledAt = (b: Board) => (Array.isArray(b.crawl_state) ? b.crawl_state[0] : b.crawl_state)?.crawled_at ?? null;
  const readable = boards.filter(b => b.ats in READERS && b.ats_board_id);

  const classify = reads.filter(r => r.provider === "local");
  const filled = classify.reduce((sum, r) => sum + (r.jobs_done ?? 0), 0);

  const problems = healthProblems({
    lastCrawl: lastCrawl.data?.started_at ?? null,
    failedCrawls24h: crawls.filter(failed).length,
    staleBoards: readable.filter(b => { const at = crawledAt(b); return !at || now - Date.parse(at) > 26 * HOUR; }).map(b => b.name),
    lastClassify: lastClassify.data?.started_at ?? null,
    failedClassify24h: classify.filter(failed).length,
    aiRuns24h: reads.filter(r => r.provider !== "local" && r.trigger === "schedule").length,
    privacyRequests: privacy.count,
  }, now);

  console.log(problems.length === 0
    ? `Healthy: ${crawls.length} crawls and ${classify.length} classify runs in 24 h, ${filled} listings filled in, ${readable.length} boards up to date, no privacy requests.`
    : `Problems:\n${problems.map(p => `- ${p}`).join("\n")}`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
