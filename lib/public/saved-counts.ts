/**
 * The rule for "N people saved this": show a number only when at least this
 * many people saved the job. The database function (supabase/migrations/
 * 20261221120000_saved_counts.sql) already refuses to return smaller counts;
 * this is the second lock, so a change on either side can't expose a small count.
 * Tested in tests/public/saved-counts.test.ts.
 */
export const MIN_SAVED_COUNT = 3;

/** Turns the function's rows into a map of job id → people, keeping only counts of 3 or more. */
export function toCountMap(rows: unknown): Map<number, number> {
  const map = new Map<number, number>();
  if (!Array.isArray(rows)) return map;
  for (const row of rows) {
    const jobId = Number((row as { job_id?: unknown })?.job_id);
    const people = Number((row as { people?: unknown })?.people);
    if (Number.isInteger(jobId) && Number.isInteger(people) && people >= MIN_SAVED_COUNT) map.set(jobId, people);
  }
  return map;
}

/** "5 people saved this" for a count of 3 or more, else null (show nothing). */
export function savedLabel(people: number | undefined): string | null {
  return people !== undefined && people >= MIN_SAVED_COUNT ? `${people} people saved this` : null;
}
