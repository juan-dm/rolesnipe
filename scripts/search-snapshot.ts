// Dev script: npm run search-snapshot. Saves the public_jobs view (public
// columns only, no descriptions) to evals/search/jobs.json, so the search eval
// scores against a frozen list of jobs, not whatever is open today.
import { writeFileSync } from "node:fs";
import { readAll } from "../lib/crawler/store";
import { createPublicClient } from "../lib/supabase-public";
import type { PublicJob } from "../lib/public/jobs";

async function main() {
  const db = createPublicClient();
  const jobs = await readAll<PublicJob>("reading public_jobs", (from, to) => db.from("public_jobs").select("*").order("id").range(from, to));
  writeFileSync("evals/search/jobs.json", JSON.stringify(jobs));
  console.log(`saved ${jobs.length} jobs`);
}
main().catch((error) => { console.error(error); process.exit(1); });
