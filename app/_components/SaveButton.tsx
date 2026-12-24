"use client";
// The Save / Saved button on a job card. JobCard stays a server component
// (static pages); this small client part fills in after load. Saving stores a
// snapshot in `saved_jobs` (see AuthProvider). Signed out, it opens the sign-up
// panel; after sign-in the button of that job scrolls into view and says it was
// saved (SignupProvider).
import { useEffect, useRef, useState } from "react";
import type { PendingSave } from "../../lib/account/pending-save";
import { safeHttpUrl } from "../../lib/public/jobs";
import { useAuth } from "./AuthProvider";
import { canAskHeardFrom, FirstSaveNotice } from "./FirstSaveNotice";
import { SavedNotice } from "./SavedNotice";
import { preloadPanel, useSignup } from "./SignupProvider";

const SHAPE = "inline-flex min-h-11 min-w-14 items-center justify-center rounded-full border px-3 text-xs font-medium sm:min-h-8";

export function SaveButton({ job, returnTo }: { job: PendingSave; returnTo?: string }) {
  const { user, loading, savedIds, savedFailed, saveJob, unsaveJob } = useAuth();
  const { ask, landing, takeLanding } = useSignup();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ saved: boolean; first: boolean; target: Element } | null>(null);
  const spot = useRef<HTMLSpanElement>(null);

  // Back from sign-in, and this is the job: go to it and say how the save went.
  const landed = landing?.jobId === job.id ? landing : null;
  const shown = !loading && user !== null && (savedIds !== null || savedFailed);
  useEffect(() => {
    if (!landed || !shown) return;
    // One frame later, the job sheet on phones (PanelFrame) has opened.
    const frame = requestAnimationFrame(() => {
      const sheet = document.querySelector("dialog:modal");
      if (!spot.current?.closest("dialog")) spot.current?.scrollIntoView({ block: "center" });
      // Behind an open sheet the message would be hidden: the button inside the sheet shows it.
      if (sheet && !sheet.contains(spot.current)) return;
      if (takeLanding(job.id)) setNotice({ saved: landed.saved, first: landed.first && canAskHeardFrom(), target: sheet ?? document.body });
    });
    return () => cancelAnimationFrame(frame);
  }, [landed, shown, job.id, takeLanding]);

  if (loading || !safeHttpUrl(job.url)) return null;
  if (!user) {
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Save this job (needs an account)"
        onPointerEnter={preloadPanel}
        onFocus={preloadPanel}
        onClick={(event) => {
          event.currentTarget.focus(); // Safari doesn't on click, and closing the panel brings the focus back here
          ask(job, returnTo ?? window.location.pathname + window.location.search);
        }}
        className={`${SHAPE} border-rule text-muted hover:border-foreground hover:text-foreground`}
      >
        Save
      </button>
    );
  }
  const closeNotice = () => {
    // The message had the keyboard: give it back to this button instead of the top of the page.
    if (document.activeElement?.closest('section[aria-label="Saved"]')) spot.current?.querySelector("button")?.focus({ preventScroll: true });
    setNotice(null);
  };
  const message =
    notice && (notice.first ? <FirstSaveNotice target={notice.target} onClose={closeNotice} /> : <SavedNotice saved={notice.saved} target={notice.target} onClose={closeNotice} />);
  // Without the saved list we can't tell Save from Saved, so there is no button. The message still shows.
  if (savedIds === null) return savedFailed ? <span ref={spot}>{message}</span> : null;
  const saved = savedIds.has(job.id);

  async function toggle() {
    const first = !saved && savedIds?.size === 0;
    setBusy(true);
    setNotice(null);
    const problem = await (saved ? unsaveJob(job.id) : saveJob(job));
    setError(problem);
    setBusy(false);
    if (first && !problem && canAskHeardFrom()) setNotice({ saved: true, first, target: spot.current?.closest("dialog:modal") ?? document.body });
  }

  return (
    <span ref={spot} className="flex flex-col items-start gap-0.5">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy}
        aria-pressed={saved}
        className={`${SHAPE} disabled:opacity-50 ${saved ? "marker border-transparent" : "border-foreground/40 hover:bg-foreground/5"}`}
      >
        {saved ? "Saved" : "Save"}
      </button>
      {error && <span className="text-xs text-red-700">{error}</span>}
      {message}
    </span>
  );
}
