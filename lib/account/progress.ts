import { lastWeeks } from "../metrics";
import type { Status } from "./board";

/** Match the date input's YYYY-MM-DD, even when UTC is already on another day. */
export function localDate(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

type Application = { status: Status; applied_on: string | null };

export function applicationProgress(rows: Application[], today: string) {
  // Both inputs are plain dates. Parse both at UTC midnight just for calendar
  // arithmetic, so daylight saving can't move a Sunday into another week.
  const end = Date.parse(today);
  const weeks = lastWeeks(end, 4);
  let thisWeek = 0;
  let lastFourWeeks = 0;
  let waiting = 0;
  let missingDate = false;
  let hasApplications = false;

  for (const { status, applied_on } of rows) {
    // A card moved to Applied by mistake keeps its date when it goes back to Saved.
    if (status === "saved") continue;
    hasApplications = true;
    if (status === "applied") waiting++;
    if (!applied_on) {
      missingDate = true;
      continue;
    }

    // Keep counting a dated application when its card moves on to Interview, Offer or Rejected.
    const date = Date.parse(applied_on);
    if (date >= weeks[0] && date <= end) {
      lastFourWeeks++;
      if (date >= weeks[3]) thisWeek++;
    }
  }

  return { thisWeek, lastFourWeeks, waiting, missingDate, hasApplications };
}
