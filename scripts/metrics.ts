// The weekly numbers, as totals: npm run metrics
// Saves come from our database; visits, searches, Apply clicks, sign-ups and where people come from, from PostHog. Read-only.
import { loadEnvFile } from "node:process";
import { HEARD_FROM } from "../lib/account/heard-from";
import { COUNTED } from "../lib/analytics";
import { readAll } from "../lib/crawler/store";
import { bySource, lastWeeks, regularsByWeek, saversByWeek, sourceName } from "../lib/metrics";
import { liveHosts } from "../lib/public/site";
import { createAdminClient } from "../lib/supabase-admin";

const WEEKS = 4;
const weeks = lastWeeks(Date.now(), WEEKS);

function table(rows: [string, (string | number)[]][]) {
  const heads = weeks.map((week, i) => new Date(week).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) + (i === WEEKS - 1 ? "*" : ""));
  for (const [label, cells] of [["Week starting", heads] as [string, string[]], ...rows])
    console.log(label.padEnd(33) + cells.map((cell) => String(cell).padStart(9)).join(""));
}

/** Runs one PostHog SQL query. Its first column is the week number: 0 is the oldest week shown. */
async function posthog(name: string, columns: string, groupBy = ""): Promise<(string | number | null)[][]> {
  const start = weeks[0] / 1000;
  const week = `intDiv(toUnixTimestamp(timestamp) - ${start}, 604800)`;
  const query = `SELECT ${week} AS week, ${columns} FROM events
    WHERE timestamp >= fromUnixTimestamp(${start}) AND event IN (${["$pageview", ...COUNTED].map((name) => `'${name}'`).join(", ")})
      AND properties.$host IN (${liveHosts().map((host) => `'${host}'`).join(", ")}) -- the live site only, not local runs
    GROUP BY week${groupBy} ORDER BY week
    LIMIT 10000`; // without a limit PostHog sends 100 rows, oldest week first
  const response = await fetch(`https://eu.posthog.com/api/projects/${process.env.POSTHOG_PROJECT_ID}/query/`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.POSTHOG_PERSONAL_API_KEY}`, "content-type": "application/json" },
    // PostHog repeats a recent answer unless told to work it out again.
    body: JSON.stringify({ name, refresh: "force_blocking", query: { kind: "HogQLQuery", query } }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`PostHog answered ${response.status}. Check the key, its Query Read permission and the project ID.`);
  return (await response.json()).results;
}

async function main() {
  loadEnvFile(".env.local");
  const db = createAdminClient();
  const saves = await readAll<{ user_id: string; saved_at: string }>("reading saves", (a, b) =>
    db.from("saved_jobs").select("user_id, saved_at").order("id").range(a, b));
  const savers = saversByWeek(saves, weeks);
  table([
    ["People saving for the first time", savers.map((week) => week.first)],
    ["People back to save again", savers.map((week) => week.cameBack)],
  ]);
  console.log("* This week so far. Removed saves and deleted accounts leave no trace, so these are minimums. Your own account counts too.\n");

  // Missing until its migration is applied (roadmap, A31): the other numbers still print.
  const { error } = await db.from("active_weeks").select("week").limit(1);
  if (error?.code === "PGRST205") console.log("Regular users: not counted yet (roadmap, A31).\n");
  else {
    const active = await readAll<{ user_id: string; week: string }>("reading active weeks", (a, b) =>
      db.from("active_weeks").select("user_id, week").order("user_id").order("week").range(a, b));
    const regulars = regularsByWeek(active, weeks);
    table([
      ["Signed-in people who came", regulars.map((week) => week.active)],
      ["Regulars (2 of the last 4 weeks)", regulars.map((week) => week.regulars)],
    ]);
    console.log("* This week so far. Counting began when A31 was applied, so earlier weeks look empty.\n");
  }

  if (!process.env.POSTHOG_PERSONAL_API_KEY || !process.env.POSTHOG_PROJECT_ID) {
    console.log("Visits, searches, Apply clicks, sign-ups and sources: add POSTHOG_PERSONAL_API_KEY and POSTHOG_PROJECT_ID to .env.local (see .env.example).");
    return;
  }
  const [totals, channels, sources, heard] = await Promise.all([
    posthog("weekly totals", "uniqIf($session_id, event = '$pageview'), countIf(event = '$pageview'), countIf(event = 'search'), countIf(event = 'apply_click'), uniqIf($session_id, event = 'signup_panel'), uniqIf($session_id, event = 'signup_continue'), uniqIf($session_id, event = 'signup_done')"),
    posthog("weekly visits by channel", "session.$channel_type AS channel, uniqIf($session_id, event = '$pageview')", ", channel"),
    posthog("weekly visits and sign-ups by source", "session.$entry_utm_source AS tag, session.$entry_referring_domain AS site, uniqIf($session_id, event = '$pageview'), uniqIf($session_id, event = 'signup_done')", ", tag, site"),
    posthog("weekly answers to where did you hear about us", "event, count()", ", event HAVING startsWith(event, 'heard_')"),
  ]);
  const column = (at: number) => weeks.map((_, week) => totals.find((row) => Number(row[0]) === week)?.[at] ?? 0);
  table([["Visits", column(1)], ["Page views", column(2)], ["Searches", column(3)], ["Apply clicks", column(4)],
    ["Visits: saw the sign-up panel", column(5)], ["Visits: continued to Google", column(6)], ["New accounts", column(7)]]);
  console.log("\nVisits by channel");
  const names = [...new Set(channels.map((row) => String(row[1] ?? "Unknown")))].sort();
  table(names.map((name) => [name, weeks.map((_, week) => channels.find((row) => Number(row[0]) === week && String(row[1] ?? "Unknown") === name)?.[2] ?? 0)]));

  const lines = bySource(sources.map(([week, tag, site, visits, signups]) => ({ week: Number(week), source: sourceName(tag, site), visits: Number(visits), signups: Number(signups) })), WEEKS);
  console.log("\nVisits by source (the tag in the link, or the site that linked to us)");
  table(lines.map((line) => [line.source.slice(0, 32), line.visits]));
  console.log("\nNew accounts by source");
  const joined = lines.filter((line) => line.signups.some((count) => count > 0));
  if (joined.length > 0) table(joined.map((line) => [line.source.slice(0, 32), line.signups]));
  else console.log("None yet. Counting began on the day this went live.");

  console.log("\nWhere people say they heard about us (asked once, after a first save)");
  const answers = HEARD_FROM.map(({ key, label }) => [label, weeks.map((_, week) => Number(heard.find((row) => Number(row[0]) === week && row[1] === key)?.[2] ?? 0))] as [string, number[]]);
  if (answers.some(([, counts]) => counts.some((count) => count > 0))) table(answers.filter(([, counts]) => counts.some((count) => count > 0)));
  else console.log("No answers yet.");
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
