import { handleSchedule } from "@vercel/schedules";
import { processLocal } from "@/lib/extract/process-local";
import { createAdminClient } from "@/lib/supabase-admin";

// Private schedule trigger in vercel.json. Separate from crawling so a slow
// board cannot use up the time available to process the latest listings.
export const maxDuration = 300;
export const POST = handleSchedule(async ({ executionId }) => {
  const db = createAdminClient();
  // /privacy promises that active weeks are deleted after 12 weeks. A failure here is
  // logged and never stops the listings; the next hour tries again. After 5 seconds it
  // gives up, so a slow answer can't use up the listings' time either.
  const { error } = await db.rpc("delete_old_active_weeks").abortSignal(AbortSignal.timeout(5000));
  if (error) console.error("Deleting old active weeks failed:", error.message);
  const result = await processLocal(db, { dryRun: false, executionId });
  console.log("Local listing processing", result);
});
