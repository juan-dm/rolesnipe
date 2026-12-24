"use client";
// The real board with made-up cards. Moves and edits stay in this tab: nothing
// is read from or sent to the database, and a reload starts again.
import { useState } from "react";
import { moveFields } from "../../lib/account/board";
import { localDate } from "../../lib/account/progress";
import { Board, type BoardRow } from "../saved/Board";

export function DemoBoard({ cards }: { cards: BoardRow[] }) {
  const [rows, setRows] = useState(cards);
  const change = async (id: number, changes: Partial<BoardRow> | null) => {
    if (changes) setRows((current) => current.map((row) => (row.id === id ? { ...row, ...changes } : row)));
    return true;
  };
  return (
    <Board
      rows={rows}
      message={null}
      onMove={async (id, to) => {
        const row = rows.find((item) => item.id === id);
        return row ? change(id, moveFields(row, to, localDate(new Date()))) : false;
      }}
      onEdit={(id, appliedOn, notes) => change(id, { applied_on: appliedOn || null, notes })}
      onRemove={(id) => setRows((current) => current.filter((row) => row.id !== id))}
    />
  );
}
