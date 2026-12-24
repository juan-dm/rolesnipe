// Dev script: npm run search-eval [-- --test] [-- --verbose]. Scores the search
// on the frozen jobs (evals/search/jobs.json) and the labelled queries
// (queries.jsonl + labels.jsonl): recall@10, rank of the first correct hit,
// precision@5 (share of the top min(R,5) that is correct), and whether nonsense queries return nothing. Queries are split
// into dev (used while tuning) and test (every third query, only scored with
// --test, so tuning can't overfit it). Labels were made by Claude subagents that
// never saw the search code.
import { existsSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import type { PublicJob } from "../lib/public/jobs";
import { fetchDescriptionScores } from "../lib/public/description-scores";
import { parseSearchQuery, runSearch } from "../lib/public/search";
import { createPublicClient } from "../lib/supabase-public";

type Query = { id: string; q: string; kind: string };
type Label = { id: string; relevant: number[]; best: number[] };
const lines = (path: string) => readFileSync(path, "utf8").trim().split("\n").map((line) => JSON.parse(line));
const jobs = JSON.parse(readFileSync("evals/search/jobs.json", "utf8")) as PublicJob[];
// --heldout: the second query set, written and labelled after the ranking was
// frozen. Scored once, all queries, for the number in the README.
const heldout = process.argv.includes("--heldout");
// --typos: misspelt queries, swapped letters and one-letter slips (queries-typos.jsonl).
const typos = process.argv.includes("--typos");
// --heldout2: the fresh held-out set (queries-heldout2.jsonl), written after the typo/description changes were frozen.
const heldout3 = process.argv.includes("--heldout3");
const heldout2 = process.argv.includes("--heldout2");
// --practice: 30 searches in English and Spanish to tune on (queries-practice.jsonl).
// Improve search with this set, and leave the held-out ones for the final check.
const practice = process.argv.includes("--practice");
// --multilingual-dev: targeted checks for known jobs on conversational queries.
// Add --compact for the keyword versions of the same queries and the same controls.
const multilingual = process.argv.includes("--multilingual-dev");
const compact = multilingual && process.argv.includes("--compact");
// --no-desc: title and fields only. Without it, description scores come from the
// public database function (the same call the site makes; needs the public Supabase values in .env.local).
const noDesc = multilingual || process.argv.includes("--no-desc");
const whole = practice || heldout || typos || heldout3 || heldout2 || multilingual;
const names = practice ? ["queries-practice", "plabels"] : heldout3 ? ["queries-heldout3", "h3labels"] : typos ? ["queries-typos", "tlabels"] : heldout2 ? ["queries-heldout2", "h2labels"] : heldout ? ["queries-heldout", "hlabels"] : ["queries", "labels"];
const development = multilingual
  ? lines("evals/search/multilingual-dev.jsonl") as (Query & { mustFind: number[]; compact?: string })[]
  : null;
const queries: Query[] = development
  ? development.map(({ compact: shorter, ...query }) => compact && shorter ? { ...query, q: shorter } : query)
  : lines(`evals/search/${names[0]}.jsonl`) as Query[];
const labelRows: Label[] = development
  ? development.map(({ id, mustFind }) => ({ id, relevant: mustFind, best: mustFind }))
  : lines(`evals/search/${names[1]}.jsonl`) as Label[];
const labels = Object.fromEntries(labelRows.map((label) => [label.id, label]));
// "english" alone is not a role: the labeller left it empty, so it is not scored.
const SKIP = new Set(["q51"]);
const TODAY = "2026-12-21";

const useTest = process.argv.includes("--test");
const verbose = process.argv.includes("--verbose");
const subset = queries.filter((query, index) => !SKIP.has(query.id) && (whole || (index % 3 === 2) === useTest));
if (!noDesc && existsSync(".env.local")) loadEnvFile(".env.local");
const db = noDesc ? null : createPublicClient();

type Row = { id: string; q: string; kind: string; recall: number | null; first: number | null; precision: number | null; none: boolean; returned: number };
async function scoreAll(): Promise<Row[]> {
  const rows: Row[] = [];
  for (const query of subset) {
    const label = labels[query.id];
    const descriptions = db ? await fetchDescriptionScores(db, parseSearchQuery(jobs, { q: query.q })) : undefined;
    const result = runSearch(jobs, { q: query.q }, TODAY, descriptions).jobs.map((job) => job.id);
    const top = result.slice(0, 10);
    const relevant = new Set(label.relevant);
    if (relevant.size === 0) {
      rows.push({ ...query, recall: null, first: null, precision: null, none: true, returned: result.length });
      continue;
    }
    const hits = top.filter((id) => relevant.has(id)).length;
    const firstAt = result.findIndex((id) => relevant.has(id));
    rows.push({
      ...query,
      recall: hits / Math.min(relevant.size, 10),
      first: firstAt === -1 ? null : firstAt + 1,
      precision: top.slice(0, 5).filter((id) => relevant.has(id)).length / Math.min(relevant.size, 5),
      none: false,
      returned: result.length,
    });
  }
  return rows;
}
async function main() {
  const rows = await scoreAll();
  const scored = rows.filter((row) => !row.none);
  const mean = (values: number[]) => (values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length);
  const recall = mean(scored.map((row) => row.recall ?? 0));
  const precision = mean(scored.map((row) => row.precision ?? 0));
  const mrr = mean(scored.map((row) => (row.first ? 1 / row.first : 0)));
  const top1 = scored.filter((row) => row.first === 1).length / scored.length;
  const top3 = scored.filter((row) => row.first !== null && row.first <= 3).length / scored.length;
  const missed = scored.filter((row) => row.first === null).length;
  const nones = rows.filter((row) => row.none);
  const noneEmpty = nones.filter((row) => row.returned === 0).length;

  console.log(`${multilingual ? (compact ? "MULTILINGUAL DEV (compact)" : "MULTILINGUAL DEV (conversational)") : practice ? "PRACTICE" : typos ? "TYPOS" : heldout3 ? "HELD-OUT 3" : heldout2 ? "HELD-OUT 2" : heldout ? "HELD-OUT" : useTest ? "TEST" : "DEV"} set${noDesc ? " (no descriptions)" : " (with descriptions)"}: ${scored.length} queries with answers, ${nones.length} with none`);
  if (multilingual) {
    const found = scored.filter((row) => row.recall !== null && row.recall > 0).length;
    console.log(`expected job in top 10  ${found}/${scored.length}`);
    console.log(`no exact match -> 0    ${noneEmpty}/${nones.length}`);
  } else {
    console.log(`recall@10        ${(recall * 100).toFixed(1)}%`);
    console.log(`precision@5     ${(precision * 100).toFixed(1)}%`);
    console.log(`first hit at #1  ${(top1 * 100).toFixed(1)}%   in top 3 ${(top3 * 100).toFixed(1)}%   MRR ${mrr.toFixed(3)}   never found ${missed}`);
    console.log(`nonsense -> 0    ${noneEmpty}/${nones.length}`);
  }
  if (verbose) {
    for (const row of rows) {
      console.log(`${row.id} ${row.kind.padEnd(8)} ${JSON.stringify(row.q).padEnd(34)} ` + (row.none ? `none, returned ${row.returned}` : `recall ${(row.recall! * 100).toFixed(0)}% first ${row.first ?? "-"} prec ${(row.precision! * 100).toFixed(0)}% returned ${row.returned}`));
    }
  }
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
