// Aggregate scores only. The frozen posting text stays out of files and logs.
import { readFileSync } from "node:fs";
import { createAdminClient } from "../lib/supabase-admin";
import { localFields } from "../lib/extract/local";

async function main() {
  const split = process.argv.includes("--test") ? "test" : "dev";
  const labels = readFileSync("evals/data/labels.jsonl", "utf8").trim().split("\n")
    .map(line => JSON.parse(line)).filter(row => row.split === split);
  const db = createAdminClient();
  const { data, error } = await db.from("eval_listings")
    .select("job_id,title,location,employment_type,description").eq("split", split);
  if (error || !data?.length) throw new Error("Unable to read evaluation sample");
  const jobs = new Map(data.map(row => [row.job_id, row]));
  let published = 0, correct = 0, eligible = 0, exact = 0, family = 0, city = 0, langs = 0;
  for (const label of labels) {
    const job = jobs.get(label.job_id);
    if (!job) throw new Error("Missing evaluation listing");
    const result = localFields(job);
    if (label.level !== "other") eligible++;
    if (result.level === "other") continue;
    published++;
    if (label.level !== "other") correct++;
    if (result.level === label.level) exact++;
    if (result.role_family === label.role_family) family++;
    const same = (a: string[], b: string[]) => [...a].sort().join("|") === [...b].sort().join("|");
    if (same(result.cities, label.cities)) city++;
    if (same(result.languages_required, label.languages_required)) langs++;
  }
  console.log({ split, sample: labels.length, eligible, published, correct, exact, family, city, langs });
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
