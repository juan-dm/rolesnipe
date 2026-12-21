// Dev script: npm run search-eval [-- --test] [-- --verbose]. Scores the search
// on the frozen jobs (evals/search/jobs.json) and the labelled queries
// (queries.jsonl + labels.jsonl): recall@10, rank of the first correct hit,
// precision@5 (share of the top min(R,5) that is correct), and whether nonsense queries return nothing. Queries are split
// into dev (used while tuning) and test (every third query, only scored with
// --test, so tuning can't overfit it). Labels were made by Claude subagents that
// never saw the search code.
import { readFileSync } from "node:fs";
import type { PublicJob } from "../lib/public/jobs";
import { runSearch } from "../lib/public/search";

type Query = { id: string; q: string; kind: string };
type Label = { id: string; relevant: number[]; best: number[] };
const lines = (path: string) => readFileSync(path, "utf8").trim().split("\n").map((line) => JSON.parse(line));
const jobs = JSON.parse(readFileSync("evals/search/jobs.json", "utf8")) as PublicJob[];
// --heldout: the second query set, written and labelled after the ranking was
// frozen. Scored once, all queries, for the number in the README.
const heldout = process.argv.includes("--heldout");
const queries = lines(heldout ? "evals/search/queries-heldout.jsonl" : "evals/search/queries.jsonl") as Query[];
const labels = Object.fromEntries((lines(heldout ? "evals/search/hlabels.jsonl" : "evals/search/labels.jsonl") as Label[]).map((label) => [label.id, label]));
// "english" alone is not a role: the labeller left it empty, so it is not scored.
const SKIP = new Set(["q51"]);
const TODAY = "2026-12-21";

const useTest = process.argv.includes("--test");
const verbose = process.argv.includes("--verbose");
const subset = queries.filter((query, index) => !SKIP.has(query.id) && (heldout || (index % 3 === 2) === useTest));

type Row = { id: string; q: string; kind: string; recall: number | null; first: number | null; precision: number | null; none: boolean; returned: number };
const rows: Row[] = subset.map((query) => {
  const label = labels[query.id];
  const result = runSearch(jobs, { q: query.q }, TODAY).jobs.map((job) => job.id);
  const top = result.slice(0, 10);
  const relevant = new Set(label.relevant);
  if (relevant.size === 0) return { ...query, recall: null, first: null, precision: null, none: true, returned: result.length };
  const hits = top.filter((id) => relevant.has(id)).length;
  const firstAt = result.findIndex((id) => relevant.has(id));
  return {
    ...query,
    recall: hits / Math.min(relevant.size, 10),
    first: firstAt === -1 ? null : firstAt + 1,
    precision: top.slice(0, 5).filter((id) => relevant.has(id)).length / Math.min(relevant.size, 5),
    none: false,
    returned: result.length,
  };
});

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

console.log(`${heldout ? "HELD-OUT" : useTest ? "TEST" : "DEV"} set: ${scored.length} queries with answers, ${nones.length} with none`);
console.log(`recall@10        ${(recall * 100).toFixed(1)}%`);
console.log(`precision@5     ${(precision * 100).toFixed(1)}%`);
console.log(`first hit at #1  ${(top1 * 100).toFixed(1)}%   in top 3 ${(top3 * 100).toFixed(1)}%   MRR ${mrr.toFixed(3)}   never found ${missed}`);
console.log(`nonsense -> 0    ${noneEmpty}/${nones.length}`);
if (verbose) {
  for (const row of rows) {
    console.log(`${row.id} ${row.kind.padEnd(8)} ${JSON.stringify(row.q).padEnd(34)} ` + (row.none ? `none, returned ${row.returned}` : `recall ${(row.recall! * 100).toFixed(0)}% first ${row.first ?? "-"} prec ${(row.precision! * 100).toFixed(0)}% returned ${row.returned}`));
  }
}
