"use client";
// The frame around the job detail panel. From xl up it is a sticky column on
// the right, beside a list that stays usable: opening it leaves the keyboard
// focus where it was. Below that it is a modal sheet over the list, so Tab
// can't reach the page behind it. Escape closes both, and so does a plain
// Close link inside, without JavaScript.
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const DESKTOP_QUERY = "(min-width: 80rem)";

export function PanelFrame({ closeHref, labelledBy, jobId, children }: { closeHref: string; labelledBy: string; jobId: number; children: React.ReactNode }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;

    const desktop = window.matchMedia(DESKTOP_QUERY);
    const previousOverflow = document.body.style.overflow;
    let wasModal = false;
    function fitPanel() {
      if (!panel) return;
      const modal = !desktop.matches;
      if (modal) {
        panel.close(); // it starts open (no-JavaScript visitors), and an open dialog can't become modal
        panel.showModal();
        document.body.style.overflow = "hidden";
      } else {
        // show() moves the focus into the panel, so only call it when coming back from the sheet.
        if (wasModal) panel.close();
        if (!panel.open) panel.show();
        document.body.style.overflow = previousOverflow;
      }
      wasModal = modal;
    }

    fitPanel();
    desktop.addEventListener("change", fitPanel);
    return () => {
      if (wasModal) panel.close();
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", fitPanel);
      requestAnimationFrame(() => {
        // Closed from inside, so the focused element is gone: put the focus back on the result it came from.
        if (!wasModal && document.activeElement !== document.body) return;
        if (window.location.pathname !== "/search" || new URLSearchParams(window.location.search).has("job")) return;
        const opener = document.getElementById(`job-result-${jobId}`) ?? document.getElementById("search-results-heading");
        opener?.focus({ preventScroll: true });
      });
    };
  }, [jobId]);

  // The sheet's own Escape is onCancel below; this one is for the desktop column.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      // A modal dialog on screen (this one as a sheet, or the sign-up panel) takes the Escape for itself.
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog:modal")) return;
      // Escape in a field belongs to the field: it closes a list or clears the search box.
      if (event.target instanceof Element && event.target.closest("input, select, textarea")) return;
      router.push(closeHref, { scroll: false });
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, closeHref]);

  return (
    <dialog
      open
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        router.push(closeHref, { scroll: false });
      }}
      className="fixed inset-0 z-40 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-background p-4 text-foreground outline-none sm:p-6 xl:inset-auto xl:sticky xl:top-4 xl:z-auto xl:h-auto xl:max-h-[calc(100vh-2rem)] xl:rounded-2xl xl:border xl:border-rule xl:bg-surface xl:p-6"
    >
      {children}
    </dialog>
  );
}
