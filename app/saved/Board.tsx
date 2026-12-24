"use client";
// The application board: one column per status. Three ways to move a card,
// all ending in the same `onMove`:
//   1. the "Move to" menu on every card (works on touch and with screen readers),
//   2. the keyboard: focus a card, Space or Enter picks it up, Left/Right
//      choose a column, Space or Enter drops it, Escape cancels,
//   3. the mouse: native HTML drag and drop (most phone browsers don't do
//      this, which is why the menu exists).
// This file only draws and announces; SavedView does the saving.
import { useEffect, useRef, useState } from "react";
import { BOARD_COLUMNS, columnPosition, groupByStatus, neighbourStatus, STATUS_LABELS, STATUSES, type Status } from "../../lib/account/board";
import { formatDate, safeHttpUrl, slugify } from "../../lib/public/jobs";
import { CompanyLogo } from "../_components/CompanyLogo";
import { ApplicationProgress } from "./ApplicationProgress";

export type BoardRow = {
  id: number;
  title: string;
  company_name: string;
  apply_url: string;
  status: Status;
  applied_on: string | null;
  notes: string;
  saved_at: string;
};

type Props = {
  rows: BoardRow[];
  /** An error from the last save, shown above the board. */
  message: string | null;
  onMove: (id: number, to: Status) => Promise<boolean>;
  onEdit: (id: number, appliedOn: string, notes: string) => Promise<boolean>;
  onRemove: (id: number) => void;
};

/** The card being moved with the keyboard (`over` is the column it is above) or the mouse. */
type Lift = { id: number; from: Status; over: Status; by: "keyboard" | "mouse" };

const BUTTON = "min-h-11 rounded-md border border-rule px-3 text-sm hover:border-foreground sm:min-h-8";

export function Board({ rows, message, onMove, onEdit, onRemove }: Props) {
  const [lift, setLift] = useState<Lift | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [rejectedOpen, setRejectedOpen] = useState(false);
  // A moved card is a new element in another column: put the focus back on it afterwards.
  const refocus = useRef<number | null>(null);
  const groups = groupByStatus(rows);
  const byId = (id: number) => rows.find((row) => row.id === id);

  useEffect(() => {
    if (refocus.current === null) return;
    document.getElementById(`card-${refocus.current}`)?.focus();
    refocus.current = null;
  });

  async function drop(id: number, to: Status) {
    const row = byId(id);
    setLift(null);
    if (!row) return;
    refocus.current = id;
    setAnnouncement(`Dropped ${row.title} in ${STATUS_LABELS[to]}.`);
    await onMove(id, to);
  }

  function onCardKeyDown(event: React.KeyboardEvent<HTMLLIElement>, row: BoardRow) {
    // Keys typed in the card's buttons and fields belong to them.
    if (event.target !== event.currentTarget) return;
    const key = event.key;
    if (!lift) {
      if (key === " " || key === "Enter") {
        event.preventDefault();
        setLift({ id: row.id, from: row.status, over: row.status, by: "keyboard" });
        setAnnouncement(`Picked up ${row.title} from ${STATUS_LABELS[row.status]}. Move left or right.`);
      }
      return;
    }
    if (lift.by !== "keyboard" || lift.id !== row.id) return;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      event.preventDefault();
      const over = neighbourStatus(lift.over, key === "ArrowLeft" ? -1 : 1);
      setLift({ ...lift, over });
      setAnnouncement(`${row.title} is now over ${STATUS_LABELS[over]}. ${columnPosition(over)}.`);
    } else if (key === " " || key === "Enter") {
      event.preventDefault();
      void drop(row.id, lift.over);
    } else if (key === "Escape") {
      event.preventDefault();
      setLift(null);
      setAnnouncement(`Cancelled. ${row.title} stays in ${STATUS_LABELS[row.status]}.`);
    }
  }

  function startMouseDrag(event: React.DragEvent<HTMLLIElement>, row: BoardRow) {
    event.dataTransfer.setData("text/plain", String(row.id));
    event.dataTransfer.effectAllowed = "move";
    // A slightly tilted copy as the thing under the pointer (skipped for reduced motion).
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const ghost = event.currentTarget.cloneNode(true) as HTMLElement;
      ghost.style.cssText = `position:fixed;top:-1000px;width:${event.currentTarget.offsetWidth}px;transform:rotate(2deg);box-shadow:0 12px 28px rgba(0,0,0,.18)`;
      document.body.appendChild(ghost);
      event.dataTransfer.setDragImage(ghost, 24, 24);
      setTimeout(() => ghost.remove(), 0);
    }
    setLift({ id: row.id, from: row.status, over: row.status, by: "mouse" });
  }

  function dropTarget(status: Status) {
    return {
      onDragOver: (event: React.DragEvent) => {
        if (lift?.by !== "mouse") return;
        event.preventDefault(); // without this the browser refuses the drop
        if (lift.over !== status) setLift({ ...lift, over: status });
      },
      onDrop: (event: React.DragEvent) => {
        if (lift?.by !== "mouse") return;
        event.preventDefault();
        // eslint-disable-next-line react-hooks/refs -- runs on drop, not during render; the rule can't tell
        void drop(lift.id, status);
      },
    };
  }

  function card(row: BoardRow) {
    const link = safeHttpUrl(row.apply_url);
    const lifted = lift?.id === row.id;
    const editing = editingId === row.id;
    return (
      <li
        key={row.id}
        id={`card-${row.id}`}
        tabIndex={0}
        draggable={!editing}
        aria-label={`${row.title}, ${row.company_name}, ${STATUS_LABELS[row.status]}`}
        aria-describedby="board-help"
        onKeyDown={(event) => onCardKeyDown(event, row)}
        onDragStart={(event) => startMouseDrag(event, row)}
        onDragEnd={() => setLift(null)}
        className={`rounded-xl border bg-surface p-3 ${
          lifted
            ? "border-dashed border-foreground/50 shadow-lg motion-safe:rotate-2 motion-safe:transition-transform"
            : "border-rule"
        } ${lifted && lift?.by === "mouse" ? "opacity-40" : ""}`}
      >
        <div className="flex items-start gap-3">
          <CompanyLogo name={row.company_name} slug={slugify(row.company_name)} size={36} />
          <div className="min-w-0">
            <h3 className="font-semibold leading-snug">{row.title}</h3>
            <p className="text-sm text-muted">{row.company_name}</p>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          {row.applied_on && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-foreground">Applied {formatDate(row.applied_on)}</span>}
          {link && (
            <a data-track="apply" href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm underline sm:min-h-0">
              Apply link<span className="sr-only"> for {row.title} (opens in a new tab)</span>
            </a>
          )}
        </div>
        {row.notes && !editing && <p className="mt-2 line-clamp-2 whitespace-pre-line text-sm text-muted">{row.notes}</p>}
        {editing ? (
          <EditPanel
            row={row}
            onCancel={() => {
              setEditingId(null);
              refocus.current = row.id;
            }}
            onSave={async (appliedOn, notes) => {
              const ok = await onEdit(row.id, appliedOn, notes);
              if (ok) {
                setEditingId(null);
                refocus.current = row.id;
                setAnnouncement("Changes saved.");
              }
            }}
          />
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex w-full items-center gap-2 text-sm">
              <span className="text-muted">Move to</span>
              <select
                value={row.status}
                onChange={(event) => {
                  refocus.current = null;
                  setAnnouncement(`Moved ${row.title} to ${STATUS_LABELS[event.target.value as Status]}.`);
                  void onMove(row.id, event.target.value as Status);
                }}
                className="min-h-11 flex-1 rounded-md border border-rule bg-background px-2 sm:min-h-8"
              >
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {STATUS_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => setEditingId(row.id)} className={BUTTON}>
              Edit<span className="sr-only"> {row.title}</span>
            </button>
            <button type="button" onClick={() => onRemove(row.id)} className={BUTTON}>
              Remove<span className="sr-only"> {row.title}</span>
            </button>
          </div>
        )}
      </li>
    );
  }

  function column(status: Status) {
    const cards = groups[status];
    const target = lift !== null && lift.over === status && lift.from !== status;
    return (
      <section
        key={status}
        aria-labelledby={`col-${status}`}
        {...dropTarget(status)}
        className={`flex w-[82%] shrink-0 snap-start flex-col gap-3 rounded-2xl p-2 md:w-auto ${target ? "bg-accent-soft/40" : ""}`}
      >
        <h2 id={`col-${status}`} className="px-1 text-lg font-semibold">
          {STATUS_LABELS[status]} <span className="font-normal text-muted">({cards.length})</span>
        </h2>
        <ul className="flex min-h-24 flex-col gap-3">
          {target && <li aria-hidden="true" className="h-16 rounded-xl border-2 border-dashed border-foreground/40" />}
          {cards.map(card)}
          {cards.length === 0 && !target && (
            <li className="rounded-xl border border-dashed border-rule p-4 text-sm text-muted">Nothing here yet</li>
          )}
        </ul>
      </section>
    );
  }

  const rejected = groups.rejected;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ApplicationProgress rows={rows} />
      <p id="board-help" className="text-sm text-muted">
        Drag a card to another column, or use its Move to menu. With a keyboard: focus a card, press Space to pick it up, Left or Right to choose a column, Space to drop, Escape to cancel.
      </p>
      {message && (
        <p role="alert" className="rounded-md border border-red-700 px-3 py-2 text-sm text-red-700">
          {message}
        </p>
      )}
      <div className="sr-only" role="status" aria-live="assertive">
        {announcement}
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
        {BOARD_COLUMNS.map(column)}
      </div>
      <details
        open={rejectedOpen || (lift !== null && lift.over === "rejected")}
        onToggle={(event) => setRejectedOpen(event.currentTarget.open)}
        {...dropTarget("rejected")}
        className={`rounded-2xl border border-rule p-3 ${lift?.over === "rejected" && lift.from !== "rejected" ? "bg-accent-soft/40" : ""}`}
      >
        <summary className="flex min-h-11 cursor-pointer items-center text-lg font-semibold">
          Rejected <span className="ml-1 font-normal text-muted">({rejected.length})</span>
        </summary>
        <ul className="mt-2 grid gap-3 md:grid-cols-4">
          {rejected.map(card)}
          {rejected.length === 0 && <li className="text-sm text-muted">Nothing here. Drop a card on this section to reject it.</li>}
        </ul>
      </details>
    </div>
  );
}

/** The small form under a card: applied date and notes. Moves focus into it and back out. */
function EditPanel({ row, onSave, onCancel }: { row: BoardRow; onSave: (appliedOn: string, notes: string) => Promise<void>; onCancel: () => void }) {
  const [appliedOn, setAppliedOn] = useState(row.applied_on ?? "");
  const [notes, setNotes] = useState(row.notes);
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  const field = "rounded-md border border-rule bg-background px-2 py-1";
  return (
    <form
      className="mt-3 flex flex-col gap-3 text-sm"
      onKeyDown={(event) => event.key === "Escape" && onCancel()}
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        await onSave(appliedOn, notes);
        setBusy(false);
      }}
    >
      <label className="flex flex-col gap-1">
        Applied on
        <input ref={first} type="date" value={appliedOn} onChange={(event) => setAppliedOn(event.target.value)} className={`min-h-11 sm:min-h-8 ${field}`} />
      </label>
      <label className="flex flex-col gap-1">
        Notes
        <textarea value={notes} maxLength={2000} rows={3} onChange={(event) => setNotes(event.target.value)} className={field} />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="min-h-11 rounded-md bg-foreground px-3 font-semibold text-background disabled:opacity-50 sm:min-h-8">
          Save changes
        </button>
        <button type="button" onClick={onCancel} className={BUTTON}>
          Cancel
        </button>
      </div>
    </form>
  );
}
