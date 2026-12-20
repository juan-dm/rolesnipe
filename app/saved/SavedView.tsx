"use client";
// The tracker, in the browser: lists your own `saved_jobs` rows (row level
// security makes sure they are only yours) and lets you change the status,
// the date you applied and your notes, or remove a row. Notes are plain text
// and shown as text, never as HTML. Nothing here goes to any AI.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatDate, safeHttpUrl } from "../../lib/public/jobs";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "../_components/AuthProvider";

const STATUSES = ["saved", "applied", "interview", "offer", "rejected"] as const;

type Row = {
  id: number;
  title: string;
  company_name: string;
  apply_url: string;
  status: (typeof STATUSES)[number];
  applied_on: string | null;
  notes: string;
  saved_at: string;
};

export function SavedView() {
  const { user, loading, reloadSaved } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    getBrowserClient()
      .from("saved_jobs")
      .select("id, title, company_name, apply_url, status, applied_on, notes, saved_at")
      .order("saved_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError("Couldn't load your saved jobs. Reload the page.");
        else setRows(data as Row[]);
      });
  }, [userId]);

  const remove = useCallback(
    async (id: number) => {
      const { error } = await getBrowserClient().from("saved_jobs").delete().eq("id", id);
      if (error) return setError("Couldn't remove it. Try again.");
      setRows((current) => (current ?? []).filter((row) => row.id !== id));
      await reloadSaved();
    },
    [reloadSaved],
  );

  if (loading) return <p className="text-sm text-muted">Loading…</p>;
  if (!user) {
    return (
      <p className="text-sm">
        <Link href="/signin?next=/saved" className="underline">
          Sign in with Google
        </Link>{" "}
        to see your saved jobs.
      </p>
    );
  }
  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (rows === null) return <p className="text-sm text-muted">Loading your saved jobs…</p>;
  if (rows.length === 0) {
    return (
      <p className="text-sm">
        Nothing saved yet. Press Save on a job in the{" "}
        <Link href="/jobs" className="underline">
          role lists
        </Link>
        .
      </p>
    );
  }
  return (
    <ul className="flex flex-col border-t border-foreground">
      {rows.map((row) => (
        <SavedRow key={row.id} row={row} onRemove={() => void remove(row.id)} />
      ))}
    </ul>
  );
}

function SavedRow({ row, onRemove }: { row: Row; onRemove: () => void }) {
  const [status, setStatus] = useState(row.status);
  const [appliedOn, setAppliedOn] = useState(row.applied_on ?? "");
  const [notes, setNotes] = useState(row.notes);
  const [message, setMessage] = useState<string | null>(null);
  const link = safeHttpUrl(row.apply_url);

  async function save() {
    // Only these three columns are sent; the database sets updated_at itself.
    const { error } = await getBrowserClient()
      .from("saved_jobs")
      .update({ status, applied_on: appliedOn || null, notes })
      .eq("id", row.id);
    setMessage(error ? "Couldn't save. Try again." : "Saved.");
  }

  return (
    <li className="border-b border-rule py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold leading-snug">
            {link ? (
              <a href={link} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {row.title}
              </a>
            ) : (
              row.title
            )}
          </h2>
          <p className="text-sm text-muted">
            {row.company_name} · saved {formatDate(row.saved_at.slice(0, 10))}
          </p>
        </div>
        <button type="button" onClick={onRemove} className="text-sm underline">
          Remove
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <label className="flex flex-col gap-1">
          Status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as Row["status"])}
            className="rounded-sm border border-foreground/40 bg-background px-2 py-1"
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value[0].toUpperCase() + value.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Applied on
          <input
            type="date"
            value={appliedOn}
            onChange={(event) => setAppliedOn(event.target.value)}
            className="rounded-sm border border-foreground/40 bg-background px-2 py-1"
          />
        </label>
      </div>
      <label className="mt-3 flex flex-col gap-1 text-sm">
        Notes
        <textarea
          value={notes}
          maxLength={2000}
          rows={3}
          onChange={(event) => setNotes(event.target.value)}
          className="rounded-sm border border-foreground/40 bg-background px-2 py-1"
        />
      </label>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={() => void save()} className="rounded-sm bg-foreground px-3 py-1 text-sm font-semibold text-background">
          Save changes
        </button>
        {message && <span className="text-sm">{message}</span>}
      </div>
    </li>
  );
}
