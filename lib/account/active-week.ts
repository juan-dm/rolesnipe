import { weekStart } from "../metrics";

/** The database says it doesn't know the function: its migration isn't applied yet (roadmap, A31). */
const NOT_THERE_YET = "PGRST202";
/** After a failed request, wait this long: every key press counts as a visit. */
const RETRY_AFTER = 60_000;

/**
 * Asks for this week to be counted, once per person and week. Call the result on
 * every visit: it also notices a new week in a tab that stayed open since the last
 * one, and tries again at the first visit a minute or more after a failed request.
 */
export function activeWeekMarker(mark: () => PromiseLike<{ error: { code?: string } | null }>, now: () => number = Date.now) {
  let counted = "";
  let retryAt = Infinity;
  return async (userId: string) => {
    const visit = `${userId} ${weekStart(now())}`;
    if (visit === counted && now() < retryAt) return;
    // Before the request, so two visits at once send one.
    counted = visit;
    retryAt = Infinity;
    const { error } = await mark();
    if (error && error.code !== NOT_THERE_YET && counted === visit) retryAt = now() + RETRY_AFTER;
  };
}
