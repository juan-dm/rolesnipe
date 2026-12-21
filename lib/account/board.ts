/**
 * The plain logic behind the /saved board: which columns exist, which one is
 * next to the left or right, what a move writes to the database and how rows
 * are grouped. No React and no database here, so it is tested on its own
 * (tests/account/board.test.ts).
 */

export const STATUSES = ["saved", "applied", "interview", "offer", "rejected"] as const;
export type Status = (typeof STATUSES)[number];

/** The columns you can reach with the arrow keys. "rejected" sits below the board, collapsed. */
export const BOARD_COLUMNS: Status[] = ["saved", "applied", "interview", "offer"];

export const STATUS_LABELS: Record<Status, string> = {
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

/**
 * The column one step left (-1) or right (+1) of `from`, or `from` itself at
 * the edge. A rejected card steps left into Offer; nothing steps right into Rejected
 * (that one is reached with the "Move to" menu or by dropping on its section).
 */
export function neighbourStatus(from: Status, step: -1 | 1): Status {
  if (from === "rejected") return step === -1 ? "offer" : "rejected";
  const index = BOARD_COLUMNS.indexOf(from) + step;
  return BOARD_COLUMNS[Math.min(Math.max(index, 0), BOARD_COLUMNS.length - 1)];
}

/** "2 of 4" for the screen-reader announcement; Rejected has no place in the row of four. */
export function columnPosition(status: Status): string {
  const index = BOARD_COLUMNS.indexOf(status);
  return index === -1 ? "below the board" : `${index + 1} of ${BOARD_COLUMNS.length} columns`;
}

export type MoveFields = { status: Status; applied_on?: string };

/**
 * What to write when a card moves to `to`. Only the status, except that
 * moving to Applied fills the applied date with `today` if it is empty.
 * `today` is "YYYY-MM-DD". Returns null when nothing changes.
 */
export function moveFields(row: { status: Status; applied_on: string | null }, to: Status, today: string): MoveFields | null {
  if (row.status === to) return null;
  if (to === "applied" && !row.applied_on) return { status: to, applied_on: today };
  return { status: to };
}

/** Rows split by status, each column keeping the order the rows came in. */
export function groupByStatus<T extends { status: Status }>(rows: T[]): Record<Status, T[]> {
  const groups: Record<Status, T[]> = { saved: [], applied: [], interview: [], offer: [], rejected: [] };
  for (const row of rows) groups[row.status].push(row);
  return groups;
}
