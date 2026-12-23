/** What `npm run health` reads from the database, and when a number means something is wrong. */
export type HealthFacts = {
  lastCrawl: string | null;
  failedCrawls24h: number;
  /** Companies we can crawl whose board hasn't been read for 26 hours. */
  staleBoards: string[];
  lastClassify: string | null;
  failedClassify24h: number;
  /** Runs of the retired AI schedule. It must stay off (docs/privacy-launch.md). */
  aiRuns24h: number;
  privacyRequests: number;
};

const olderThan = (at: string | null, minutes: number, now: number) =>
  at === null || now - Date.parse(at) > minutes * 60_000;

/** One plain sentence per problem, most important first. Empty when all is well. */
export function healthProblems(f: HealthFacts, now = Date.now()): string[] {
  const out: string[] = [];
  if (f.privacyRequests > 0) out.push(`${f.privacyRequests} privacy request(s) waiting. Juan answers these in the Supabase dashboard, table privacy_requests. Never print the rows.`);
  if (f.aiRuns24h > 0) out.push(`The retired AI extraction ran ${f.aiRuns24h} time(s) in 24 h. It must stay off.`);
  // The crawl runs every 30 minutes and classify every hour, both up to 15 minutes late.
  if (olderThan(f.lastCrawl, 60, now)) out.push(`No crawl since ${f.lastCrawl ?? "ever"}. The schedule or the deploy is broken.`);
  if (olderThan(f.lastClassify, 90, now)) out.push(`No classify run since ${f.lastClassify ?? "ever"}. New jobs aren't reaching the site.`);
  if (f.failedCrawls24h > 0) out.push(`${f.failedCrawls24h} crawl run(s) failed in 24 h. Reason: crawl_runs.error.`);
  if (f.failedClassify24h > 0) out.push(`${f.failedClassify24h} classify run(s) failed in 24 h. Reason: extraction_runs.error.`);
  if (f.staleBoards.length > 0) out.push(`Not read for 26 h: ${f.staleBoards.join(", ")}. Reason: crawl_state.error.`);
  return out;
}
