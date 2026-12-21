"use client";
// The frame around the job detail panel. From xl up it is a sticky column on
// the right. Below that it is a full-screen sheet over the list: it takes
// keyboard focus when it opens, locks the page behind it and closes on Escape
// (a plain Close link inside does the same without JavaScript).
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const SHEET_QUERY = "(max-width: 1279px)";

export function PanelFrame({ closeHref, labelledBy, jobId, children }: { closeHref: string; labelledBy: string; jobId: number; children: React.ReactNode }) {
  const router = useRouter();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const isSheet = window.matchMedia(SHEET_QUERY).matches;
    if (isSheet) {
      ref.current?.focus();
      const before = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = before;
      };
    }
  }, [jobId]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") router.push(closeHref, { scroll: false });
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, closeHref]);

  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-labelledby={labelledBy}
      className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-background p-4 outline-none sm:p-6 xl:static xl:z-auto xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto xl:rounded-2xl xl:border xl:border-rule xl:bg-surface xl:p-6 xl:sticky xl:top-4"
    >
      {children}
    </aside>
  );
}
