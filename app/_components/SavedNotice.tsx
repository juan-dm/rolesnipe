"use client";
// The short message at the bottom of the screen when someone is brought back
// from sign-in to the job they were saving. It goes away by itself, on its cross,
// or when they leave the page. `target` is the page, or the open job sheet on
// phones: nothing outside an open sheet can be pressed.
import Link from "next/link";
import { useEffect, useEffectEvent } from "react";
import { createPortal } from "react-dom";

const SHOWN_MS = 12_000;

export function SavedNotice({ saved, target, onClose }: { saved: boolean; target: Element; onClose: () => void }) {
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const timer = setTimeout(() => close(), SHOWN_MS);
    return () => clearTimeout(timer);
  }, []);

  return createPortal(
    <div
      role="status"
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl bg-forest py-1.5 pl-4 pr-1.5 text-sm text-on-forest shadow-[0_18px_40px_-16px_rgba(7,24,27,0.7)] motion-safe:transition-[translate,opacity] motion-safe:duration-300 starting:translate-y-4 starting:opacity-0"
    >
      {saved ? (
        <span className="flex flex-wrap items-center gap-x-2.5">
          <span className="font-semibold">Saved to your shortlist</span>
          <Link href="/saved" onClick={onClose} className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-on-forest!">
            See it
          </Link>
        </span>
      ) : (
        <span className="py-2.5">You&apos;re signed in, but this job wasn&apos;t saved. Reload the page and press Save.</span>
      )}
      <button type="button" onClick={onClose} aria-label="Close message" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-on-forest/15 focus-visible:outline-on-forest!">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M5 5l10 10M15 5L5 15" />
        </svg>
      </button>
    </div>,
    target,
  );
}
