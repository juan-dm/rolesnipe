"use client";
// The panel between pressing Save while signed out and Google's page: what an
// account gives you, one button, and several ways to close it (the cross, "Not
// now", Escape, a tap outside, the browser's Back). A native modal dialog, so it
// also opens above the job sheet on phones, which is one itself.
// Loaded only when needed (SignupProvider): the company logos in it are heavy.
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import type { PendingSave } from "../../lib/account/pending-save";
import { SIGNUP_PANEL_SEEN } from "../../lib/analytics";
import { GoogleButton } from "./GoogleButton";
import { JobOnTrack } from "./JobOnTrack";
import { SignupBenefits } from "./SignupBenefits";

export function SignupPanel({ job, returnTo, onClose }: { job: PendingSave; returnTo: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = () => ref.current?.close(); // the dialog's own close puts the focus back on the Save button

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // The page behind can't scroll, and doesn't jump sideways where its scrollbar was.
    // Set on <html>: the job sheet (PanelFrame) does the same on <body>, and with one
    // shared setting the last to close would put the other's lock back.
    const page = document.documentElement;
    document.body.style.paddingRight = `${window.innerWidth - page.clientWidth}px`;
    page.style.overflow = "hidden";
    dialog.showModal();
    heading.current?.focus();
    document.dispatchEvent(new Event(SIGNUP_PANEL_SEEN)); // counted in instrumentation-client.ts
    const onBack = () => dialog.close();
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      dialog.close();
      document.body.style.paddingRight = "";
      page.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="signup-title"
      // React runs effects twice in development: ignore the close that comes from the first run.
      onClose={() => !ref.current?.open && onClose()}
      onClick={(event) => event.target === event.currentTarget && close()}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[94dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-surface p-0 text-foreground shadow-[0_30px_80px_-20px_rgba(7,24,27,0.6)] backdrop:bg-[#07181b]/60 motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:ease-out starting:translate-y-10 starting:opacity-0 sm:inset-0 sm:m-auto sm:h-fit sm:w-[27rem] sm:rounded-3xl sm:starting:translate-y-4"
    >
      <div className="bg-forest px-5 pb-5 pt-4 text-on-forest sm:px-7 sm:pt-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="signup-title" ref={heading} tabIndex={-1} className="display pt-2 text-[1.6rem] outline-none! sm:text-3xl">
            Sign in to save this <span className="serif text-[1.1em]">role</span>
          </h2>
          <button type="button" onClick={close} aria-label="Close" className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-on-forest/15 focus-visible:outline-on-forest!">
            <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
        <JobOnTrack job={job} saved={false} />
      </div>
      <div className="flex flex-col gap-5 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-5 sm:px-7 sm:pb-5">
        <SignupBenefits />
        <div>
          <GoogleButton next={returnTo} job={job} track="signup_continue" />
          <p className="mt-3 text-center text-xs text-muted">
            Free. Google shares your name, email and photo.{" "}
            <Link href="/privacy" onClick={close} className="inline-block py-1 underline">
              Privacy
            </Link>
          </p>
          <button type="button" onClick={close} className="mx-auto mt-1 flex min-h-11 items-center px-4 text-sm font-semibold underline underline-offset-4">
            Not now, keep browsing
          </button>
        </div>
      </div>
    </dialog>
  );
}
