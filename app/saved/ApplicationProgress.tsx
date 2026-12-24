import { useSyncExternalStore } from "react";
import { applicationProgress, localDate } from "../../lib/account/progress";
import type { BoardRow } from "./Board";

// Keep an open board current across midnight, including after a sleeping tab wakes.
function subscribeToDay(notify: () => void) {
  let timer: number;
  function refresh() {
    window.clearTimeout(timer);
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
    notify();
  }
  refresh();
  document.addEventListener("visibilitychange", refresh);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
  };
}

function Total({ label, count }: { label: string; count: number }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 md:justify-center md:px-3">
      <dt>{label}</dt>
      <dd className={count ? "rounded-full bg-accent-soft px-3 py-0.5 font-semibold" : "text-muted"}>{count || "None"}</dd>
    </div>
  );
}

export function ApplicationProgress({ rows }: { rows: BoardRow[] }) {
  // The server doesn't know the visitor's time zone.
  const today = useSyncExternalStore(subscribeToDay, () => localDate(new Date()), () => null);
  if (!today) return null;
  const { thisWeek, lastFourWeeks, waiting, missingDate, hasApplications } = applicationProgress(rows, today);

  return (
    <section aria-label="Applications" className="rounded-2xl border border-rule bg-surface px-4 py-3 text-sm md:px-0">
      {hasApplications ? (
        <>
          <dl className="grid md:grid-cols-3 md:divide-x md:divide-rule">
            <Total label="Applied this week" count={thisWeek} />
            <Total label="Applied in the last 4 weeks" count={lastFourWeeks} />
            <Total label="Waiting for a reply" count={waiting} />
          </dl>
          {missingDate && <p className="mt-2 text-muted md:text-center">Only jobs with an application date count towards weekly totals.</p>}
        </>
      ) : (
        <p className="md:px-5">Move a job to Applied to see your weekly totals here.</p>
      )}
    </section>
  );
}
