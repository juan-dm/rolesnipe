/**
 * Writes the weekly email for a made-up person to a file, so it can be looked at.
 * Sends nothing, reads no person's data and writes nothing to the database: the
 * jobs come from the public list, through the public key.
 *
 * Run: npm run email-preview -- [folder]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { EMAIL_WEEKDAY, jobsForEmail, renderWeeklyEmail, type Reader } from "../lib/account/weekly-email";
import { readAll } from "../lib/crawler/store";
import type { PublicJob } from "../lib/public/jobs";
import { createPublicClient } from "../lib/supabase-public";

const DAY = 86_400_000;

async function main() {
  loadEnvFile(".env.local");
  const db = createPublicClient();
  const jobs = await readAll<PublicJob>("reading public_jobs", (from, to) => db.from("public_jobs").select("*").order("id").range(from, to));
  // As if today were the last email day, with an email the week before.
  const now = new Date();
  now.setTime(now.getTime() - ((now.getUTCDay() - EMAIL_WEEKDAY + 7) % 7) * DAY);
  const madeUp: Reader = {
    profile: { grad_year: 2028, languages: ["en", "es"], countries: ["GB", "ES"], role_families: ["swe", "ai", "data"] },
    savedJobIds: new Set(),
    weeklySince: new Date(now.getTime() - 60 * DAY).toISOString(),
    lastSentAt: new Date(now.getTime() - 7 * DAY).toISOString(),
    stopCode: "00000000-0000-4000-8000-000000000000",
  };
  const fresh = jobsForEmail(madeUp, jobs.filter((job) => Date.parse(job.first_seen_at) <= now.getTime()), now);
  console.log(`Made-up person: graduates 2028, English and Spanish, UK and Spain, software, AI and data. New roles that week: ${fresh.length}.`);
  if (fresh.length === 0) return console.log("No email would be written.");
  const email = renderWeeklyEmail(fresh, madeUp);
  const folder = resolve(process.argv[2] ?? join(tmpdir(), "rolesnipe-email"));
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "weekly.html"), email.html);
  writeFileSync(join(folder, "weekly.txt"), `Subject: ${email.subject}\n\n${email.text}`);
  console.log(`Subject: ${email.subject}\nWritten to ${folder}: weekly.html and weekly.txt. Nothing was sent.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
