import type { SupabaseClient } from "@supabase/supabase-js";
import { chunks, throwIf } from "../crawler/store";
import { listingLevel, localFields, titleLeavesLevelOpen, type Source } from "./local";

/** How stored answers name these rules. Change the version whenever the rules change: every local answer is then worked out again. */
export const LOCAL_READER = { provider: "local", model: "rules", prompt_version: "local-v2" };
/** A crawl stamps its jobs up to five minutes before it saves them, and a run reads for a few minutes. An hour is more than enough for both. */
const OVERLAP_MS = 3_600_000;
type Previous = { provider: string; extracted_at: string; prompt_version: string };
type Row = Source & { id: number; updated_at: string; job_extractions: Previous[] };

/**
 * `readUpTo`: until when these rules have read every description, or null if they
 * never have (see descriptionsReadUpTo).
 */
export function needsProcessing(row: Row, readUpTo: string | null): boolean {
  const prior = [...row.job_extractions]
    .sort((a, b) => Date.parse(b.extracted_at) - Date.parse(a.extracted_at))[0];
  // Never downgrade an existing full extraction to the smaller rule set.
  if (prior) return prior.provider === LOCAL_READER.provider &&
    (prior.prompt_version !== LOCAL_READER.prompt_version || Date.parse(row.updated_at) > Date.parse(prior.extracted_at) - OVERLAP_MS);
  if (listingLevel(row) !== "other") return true;
  // Only the description can tell. Most of these jobs aren't for juniors and get no
  // answer, so without this check every run would read thousands of descriptions again.
  const associate = /\b(associate|development representative|sdr|bdr)\b/i.test(row.title);
  return (associate || titleLeavesLevelOpen(row.title)) && (readUpTo === null || Date.parse(row.updated_at) > Date.parse(readUpTo));
}

/**
 * The last run of these same rules that finished without an error has read every
 * open job up to its start. New rules (a new version) start from the beginning.
 */
async function descriptionsReadUpTo(db: SupabaseClient): Promise<string | null> {
  const { data, error } = await db.from("extraction_runs").select("started_at")
    .match(LOCAL_READER).is("error", null).not("finished_at", "is", null)
    .order("started_at", { ascending: false }).limit(1).maybeSingle();
  throwIf(error, "reading the last run");
  return data ? new Date(Date.parse(data.started_at) - OVERLAP_MS).toISOString() : null;
}

/** Page by page from the last ID, not by position: a job closed in between would shift the next page, and a job skipped here isn't read again. */
async function openListings(db: SupabaseClient): Promise<Row[]> {
  const open: Row[] = [];
  for (;;) {
    const { data, error } = await db.from("jobs")
      .select("id,title,location,employment_type,seniority,updated_at,job_extractions(provider,prompt_version,extracted_at)")
      .is("job_extractions.error", null)
      .is("closed_at", null).neq("countries", "{}")
      .gt("id", open.at(-1)?.id ?? 0).order("id").limit(1000);
    throwIf(error, "reading open listings");
    if (!data?.length) return open;
    open.push(...(data as Row[]));
  }
}

export async function processLocal(db: SupabaseClient, options: { dryRun: boolean; executionId?: string }) {
  const readUpTo = await descriptionsReadUpTo(db);
  const open = await openListings(db);
  const pending = open.filter(row => needsProcessing(row, readUpTo));
  const summary = { open: open.length, screened: pending.length, eligible: 0, expired: 0, written: 0 };
  const now = new Date().toISOString();
  const prior = new Set(pending.filter(j => j.job_extractions.length > 0).map(j => j.id));
  const answers: (ReturnType<typeof localFields> & { job_id: number; description_hash: string | null; extracted_at: string } & typeof LOCAL_READER)[] = [];
  // Four requests at a time: the first run of new rules reads every description, about 100 requests.
  for (const group of chunks(chunks(pending, 40), 4)) {
    const pages = await Promise.all(group.map(batch => db.from("jobs")
      .select("id,title,location,employment_type,seniority,description,description_hash")
      .in("id", batch.map(j => j.id)).is("closed_at", null).neq("countries", "{}")));
    for (const { error } of pages) throwIf(error, "reading listing details");
    for (const job of pages.flatMap(page => page.data ?? [])) {
      const fields = localFields(job);
      // A revision can turn a local internship into a senior role. Retire that answer too.
      if (fields.level === "other" && !prior.has(job.id)) continue;
      if (fields.deadline && fields.deadline < now.slice(0, 10)) summary.expired++;
      else if (fields.level !== "other") summary.eligible++;
      answers.push({ ...LOCAL_READER, ...fields, job_id: job.id, description_hash: job.description_hash, extracted_at: now });
    }
  }
  if (options.dryRun) return summary;
  const { data: run, error } = await db.from("extraction_runs").insert({
    ...LOCAL_READER, trigger: options.executionId ? "schedule" : "manual", execution_id: options.executionId ?? null,
  }).select("id").single();
  if (options.executionId && error?.code === "23505") return summary;
  throwIf(error, "starting local processing");
  if (!run) throw new Error("Missing local run ID");
  let failure: string | null = null;
  try {
    for (const batch of chunks(answers)) {
      const write = await db.from("job_extractions").upsert(batch.map(x => ({ ...x, run_id: run.id })),
        { onConflict: "job_id,prompt_version,provider,model" });
      throwIf(write.error, "saving local results");
      summary.written += batch.length;
    }
  } catch (error) {
    // Kept in the run's row: `npm run health` points there when a run fails.
    failure = (error instanceof Error ? error.message : String(error)).slice(0, 500);
    throw error;
  } finally {
    const finished = new Date().toISOString();
    const update = await db.from("extraction_runs").update({
      jobs_done: summary.written, jobs_failed: answers.length - summary.written, finished_at: finished,
      updated_at: finished, error: failure,
    }).eq("id", run.id);
    throwIf(update.error, "finishing local processing");
  }
  return summary;
}
