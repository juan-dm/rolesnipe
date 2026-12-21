"use client";
// The tracker, in the browser: loads your own `saved_jobs` rows (row level
// security makes sure they are only yours) and passes them to the board. A
// move or an edit shows at once, is sent to the database, and is rolled back
// with a message if the database says no. Notes are plain text, never HTML.
// Nothing here goes to any AI.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { moveFields, type MoveFields } from "../../lib/account/board";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "../_components/AuthProvider";
import { Board, type BoardRow } from "./Board";

export function SavedView() {
  const { user, loading, reloadSaved } = useAuth();
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    getBrowserClient()
      .from("saved_jobs")
      .select("id, title, company_name, apply_url, status, applied_on, notes, saved_at")
      .order("saved_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setLoadError("Couldn't load your saved jobs. Reload the page.");
        else setRows(data as BoardRow[]);
      });
  }, [userId]);

  /** Shows `changes` now, writes them, and puts the old values back if the write fails. */
  const update = useCallback(
    async (id: number, changes: Partial<BoardRow>, failure: string): Promise<boolean> => {
      const row = rows?.find((item) => item.id === id);
      if (!row) return false;
      // The old value of each field we are about to change, for the roll-back.
      const previous = Object.fromEntries(Object.keys(changes).map((key) => [key, row[key as keyof BoardRow]]));
      setMessage(null);
      setRows((current) => (current ?? []).map((item) => (item.id === id ? { ...item, ...changes } : item)));
      // Only the changed columns are sent; the database sets updated_at itself.
      const { error } = await getBrowserClient().from("saved_jobs").update(changes).eq("id", id);
      if (error) {
        setRows((current) => (current ?? []).map((item) => (item.id === id ? { ...item, ...previous } : item)));
        setMessage(failure);
        return false;
      }
      return true;
    },
    [rows],
  );

  const move = useCallback(
    async (id: number, to: BoardRow["status"]) => {
      const row = rows?.find((item) => item.id === id);
      if (!row) return false;
      const fields: MoveFields | null = moveFields(row, to, new Date().toISOString().slice(0, 10));
      return fields ? update(id, fields, "Couldn't move that card. It is back where it was.") : true;
    },
    [rows, update],
  );

  const edit = useCallback(
    (id: number, appliedOn: string, notes: string) => update(id, { applied_on: appliedOn || null, notes }, "Couldn't save your changes. Try again."),
    [update],
  );

  const remove = useCallback(
    async (id: number) => {
      const { error } = await getBrowserClient().from("saved_jobs").delete().eq("id", id);
      if (error) return setMessage("Couldn't remove it. Try again.");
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
  if (loadError) return <p className="text-sm text-red-700">{loadError}</p>;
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
  return <Board rows={rows} message={message} onMove={move} onEdit={edit} onRemove={(id) => void remove(id)} />;
}
