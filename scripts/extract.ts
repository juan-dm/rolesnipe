// Preview by default. Only --apply writes local answers.
import { parseArgs } from "node:util";
import { loadEnvFile } from "node:process";
import { processLocal } from "../lib/extract/process-local";
import { refuseAtNight } from "../lib/night-guard.mjs";
import { createAdminClient } from "../lib/supabase-admin";

async function main() {
  const { values } = parseArgs({ options: { apply: { type: "boolean" }, "dry-run": { type: "boolean" } } });
  if (values.apply && values["dry-run"]) throw new Error("Choose either --apply or --dry-run");
  if (values.apply) refuseAtNight("extract --apply");
  loadEnvFile(".env.local");
  console.log(await processLocal(createAdminClient(), { dryRun: !values.apply }));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
