import { handleSchedule } from "@vercel/schedules";
import { processLocal } from "@/lib/extract/process-local";
import { createAdminClient } from "@/lib/supabase-admin";

// Private schedule trigger in vercel.json. Separate from crawling so a slow
// board cannot use up the time available to process the latest listings.
export const maxDuration = 300;
export const POST = handleSchedule(async ({ executionId }) => {
  const result = await processLocal(createAdminClient(), { dryRun: false, executionId });
  console.log("Local listing processing", result);
});
