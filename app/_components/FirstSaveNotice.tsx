"use client";
// The message after someone's first save: it worked, and one optional question,
// where did you hear about us. Asked once per browser. It stays until it is
// answered or closed, and blocks nothing: the page behind works as usual. The
// answer is counted without who gave it (instrumentation-client.ts, /privacy).
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HEARD_ASKED_KEY, HEARD_FROM, HEARD_FROM_ANSWERED, type HeardFrom } from "../../lib/account/heard-from";

const THANKS_MS = 4_000;

/** True when this browser hasn't been asked yet. If it has no storage, we don't ask: it would ask every time. */
export function canAskHeardFrom(): boolean {
  try {
    return localStorage.getItem(HEARD_ASKED_KEY) === null;
  } catch {
    return false;
  }
}

export function FirstSaveNotice({ target, onClose }: { target: Element; onClose: () => void }) {
  const [answered, setAnswered] = useState(false);
  const thanks = useRef<HTMLParagraphElement>(null);
  const close = useEffectEvent(onClose);
  // Remembered once it is on the screen, not before: a save can end after the person has left.
  useEffect(() => {
    try {
      localStorage.setItem(HEARD_ASKED_KEY, "1");
    } catch {
      // Storage is full: the worst case is one more question.
    }
  }, []);
  useEffect(() => {
    if (!answered) return;
    thanks.current?.focus(); // the pressed answer is gone, so the keyboard would start again at the top
    const timer = setTimeout(() => close(), THANKS_MS);
    return () => clearTimeout(timer);
  }, [answered]);

  function answer(key: HeardFrom) {
    document.dispatchEvent(new CustomEvent(HEARD_FROM_ANSWERED, { detail: key }));
    setAnswered(true);
  }

  return createPortal(
    <section
      aria-label="Saved"
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto rounded-2xl bg-forest py-1.5 pl-4 pr-1.5 text-sm text-on-forest shadow-[0_18px_40px_-16px_rgba(7,24,27,0.7)] motion-safe:transition-[translate,opacity] motion-safe:duration-300 starting:translate-y-4 starting:opacity-0"
    >
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="flex flex-wrap items-center gap-x-2.5">
          <span className="font-semibold">Saved to your shortlist</span>
          <Link href="/saved" onClick={onClose} className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-on-forest!">
            See it
          </Link>
        </p>
        <button type="button" onClick={onClose} aria-label="Close message" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-on-forest/15 focus-visible:outline-on-forest!">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>
      {answered ? (
        <p ref={thanks} tabIndex={-1} className="pb-2.5 outline-none">
          Thank you, that helps.
        </p>
      ) : (
        <div role="group" aria-labelledby="heard-from" className="pb-2.5 pr-2.5">
          <p id="heard-from">One question, if you like: where did you hear about us?</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {HEARD_FROM.map(({ key, label }) => (
              <button key={key} type="button" onClick={() => answer(key)} className="inline-flex min-h-11 items-center rounded-full border border-on-forest/40 px-3.5 hover:bg-on-forest/15 focus-visible:outline-on-forest!">
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-xs opacity-80">We count the answer, not who gave it.</p>
        </div>
      )}
    </section>,
    target,
  );
}
