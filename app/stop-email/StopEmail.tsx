"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const SAYS = {
  ready: "",
  busy: "Stopping…",
  done: "Done. You won't get the weekly email any more. Your account and saved jobs stay as they are.",
  "bad-link": "This link isn't complete. Open it again from the email, or turn the email off in your account.",
  failed: "That didn't work. Try again in a moment, or turn the email off in your account.",
};

export function StopEmail() {
  const [state, setState] = useState<keyof typeof SAYS>("ready");
  const answer = useRef<HTMLParagraphElement>(null);
  // The pressed button is gone then, so the keyboard would start again at the top.
  useEffect(() => {
    if (state === "done") answer.current?.focus();
  }, [state]);

  async function stop() {
    setState("busy");
    const code = new URLSearchParams(window.location.search).get("code") ?? "";
    const response = await fetch(`/api/stop-email?${new URLSearchParams({ code })}`, { method: "POST" }).catch(() => null);
    setState(response?.ok ? "done" : response?.status === 400 ? "bad-link" : "failed");
  }

  return (
    <div className="flex flex-col items-start gap-4 text-sm">
      {state !== "done" && (
        <button
          type="button"
          onClick={() => void stop()}
          disabled={state === "busy"}
          className="min-h-11 rounded-full bg-foreground px-6 font-semibold text-background disabled:opacity-50"
        >
          Stop this email
        </button>
      )}
      <p ref={answer} tabIndex={-1} role="status" className="outline-none">{SAYS[state]}</p>
      <Link href="/account" className="underline">
        Go to your account
      </Link>
    </div>
  );
}
