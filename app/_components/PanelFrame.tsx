"use client";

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
      panel.close();
      wasModal = !desktop.matches;
      if (!wasModal) {
        panel.show();
        document.body.style.overflow = previousOverflow;
      } else {
        panel.showModal();
        document.body.style.overflow = "hidden";
      }
    }

    fitPanel();
    desktop.addEventListener("change", fitPanel);
    return () => {
      panel.close();
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", fitPanel);
      if (wasModal) requestAnimationFrame(() => {
        if (window.location.pathname !== "/search" || new URLSearchParams(window.location.search).has("job")) return;
        const opener = document.getElementById(`job-result-${jobId}`) ?? document.getElementById("search-results-heading");
        opener?.focus({ preventScroll: true });
      });
    };
  }, [jobId]);

  function close() {
    router.push(closeHref, { scroll: false });
  }

  return (
    <dialog
      open
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.currentTarget.matches(":modal")) close();
      }}
      className="fixed inset-0 z-40 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-background p-4 text-foreground outline-none sm:p-6 xl:inset-auto xl:sticky xl:top-4 xl:z-auto xl:h-auto xl:max-h-[calc(100vh-2rem)] xl:rounded-2xl xl:border xl:border-rule xl:bg-surface xl:p-6"
    >
      {children}
    </dialog>
  );
}
