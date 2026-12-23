// Server part of "New for you this week": picks the early-career jobs first
// seen in the last 7 days (a few dozen, from the cached public jobs) and hands
// them to the browser part, which matches them to the signed-in user's profile.
import { connection } from "next/server";
import { seenThisWeek } from "../../lib/account/new-for-you";
import { getPublicJobs } from "../../lib/public/queries";
import { NewForYou } from "./NewForYou";

export async function NewThisWeek() {
  // "Now" must be the visitor's now, not the build's: wait for a real request.
  await connection();
  let jobs;
  try {
    jobs = seenThisWeek(await getPublicJobs(), new Date());
  } catch {
    // This list is extra: if reading the jobs fails, the saved-jobs tracker above must still work.
    return null;
  }
  return <NewForYou jobs={jobs} />;
}
