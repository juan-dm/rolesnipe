"use client";
// "N people saved this", for the jobs on one list. The list's server part is
// static, so the counts are fetched once in the browser for all the jobs on
// the page (one call), and each row picks its own. Shown only for counts of 3
// or more (lib/public/saved-counts.ts). If the database function isn't there
// yet (the migration isn't applied), the call fails and every row shows nothing.
import { createContext, useContext, useEffect, useState } from "react";
import { savedLabel, toCountMap } from "../../lib/public/saved-counts";
import { getBrowserClient } from "../../lib/supabase-browser";

/** Matches the 200-id limit in supabase/migrations/20261221120000_saved_counts.sql. */
const BATCH = 200;

const CountsContext = createContext<Map<number, number>>(new Map());

export function SavedCountsProvider({ jobIds, children }: { jobIds: number[]; children: React.ReactNode }) {
  const [counts, setCounts] = useState<Map<number, number>>(new Map());
  const key = jobIds.join(",");

  useEffect(() => {
    if (jobIds.length === 0) return;
    let ignore = false;
    // The database function takes at most 200 ids a call: ask in batches.
    const db = getBrowserClient();
    const batches: number[][] = [];
    for (let i = 0; i < jobIds.length; i += BATCH) batches.push(jobIds.slice(i, i + BATCH));
    Promise.all(batches.map((ids) => db.rpc("saved_counts", { job_ids: ids })))
      .then((answers) => {
        if (ignore || answers.some((answer) => answer.error)) return;
        const merged = new Map<number, number>();
        for (const answer of answers) for (const [id, people] of toCountMap(answer.data)) merged.set(id, people);
        setCounts(merged);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
    // `key` stands for the list of ids.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <CountsContext.Provider value={counts}>{children}</CountsContext.Provider>;
}

export function SavedBy({ jobId }: { jobId: number }) {
  const label = savedLabel(useContext(CountsContext).get(jobId));
  return label ? <span className="text-xs text-muted">{label}</span> : null;
}
