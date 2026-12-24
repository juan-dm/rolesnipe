import { weekStart } from "../metrics";

/** The database says it doesn't know the function: its migration isn't applied yet (roadmap, A31). */
const NOT_THERE_YET = "PGRST202";

/**
 * Asks for this week to be counted, once per person and week. Call the result on
 * every visit: it also notices a new week in a tab that stayed open since the last
 * one, and tries again at the next visit if the request failed.
 */
export function activeWeekMarker(mark: () => PromiseLike<{ error: { code?: string } | null }>, now: () => number = Date.now) {
  let counted = "";
  return async (userId: string) => {
    const visit = `${userId} ${weekStart(now())}`;
    if (visit === counted) return;
    counted = visit; // before the request, so two visits at once send one
    const { error } = await mark();
    if (error && error.code !== NOT_THERE_YET && counted === visit) counted = "";
  };
}
