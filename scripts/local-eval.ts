/**
 * Runs the local rules (lib/extract/local.ts) on the frozen eval listings and
 * writes their answers in the same format as a model's, so the same scorer
 * compares them:
 *
 *   npm run local-eval
 *   python3 evals/score.py --prompt local-v1 --split dev     (or dev2, test)
 *
 * Reads eval_listings with the secret key; no AI and no database writes. The
 * answers file is gitignored like the others, and no listing text goes in it.
 */
import { writeFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { localFields } from "../lib/extract/local";
import { LOCAL_READER } from "../lib/extract/process-local";
import { createAdminClient } from "../lib/supabase-admin";

async function main() {
  loadEnvFile(".env.local");
  const { data, error } = await createAdminClient()
    .from("eval_listings")
    .select("job_id,title,location,employment_type,description")
    .order("job_id");
  if (error || !data?.length) throw new Error(`reading the eval listings: ${error?.message ?? "none found"}`);
  const lines = data.map((listing) => {
    const { level, role_family, cities, languages_required, visa_sponsorship } = localFields(listing);
    // The rules never read the stack or graduation years, so those stay empty.
    return JSON.stringify({
      job_id: listing.job_id, ...LOCAL_READER, error: null, level, role_family, cities, languages_required,
      stack: [], grad_year_min: null, grad_year_max: null, visa_sponsorship,
    });
  });
  const file = `evals/data/answers-${LOCAL_READER.prompt_version}.jsonl`;
  writeFileSync(file, lines.join("\n") + "\n");
  console.log(`${lines.length} answers written to ${file}`);
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
