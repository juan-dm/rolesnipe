"use client";

import { useEffect, useState } from "react";
import { SITE_URL } from "../../lib/public/site";

const buttonStyle = "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90";

export function SendList({ href }: { href: string }) {
  const url = SITE_URL + href;
  const [status, setStatus] = useState<"copied" | "manual" | null>(null);

  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus(null), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  const manual = (
    <label className="mt-2 block text-sm">
      Copy this link
      <input
        readOnly
        value={url}
        onFocus={(event) => event.currentTarget.select()}
        className="mt-1 block min-h-11 w-full rounded-lg border border-foreground/40 bg-surface px-3 text-base"
      />
    </label>
  );

  return (
    <div className="min-w-0">
      <button type="button" className={`send-list ${buttonStyle}`} onClick={copy}>
        Send this list<span className="sr-only"> by copying the link</span>
      </button>
      <p className="text-sm text-muted" aria-live="polite">
        {status === "copied" && "Link copied"}
        {status === "manual" && "Could not copy automatically."}
      </p>
      {status === "manual" && manual}
      <noscript>
        {/* Without React, streamed results stay hidden after the footer. Reveal only the list. */}
        <style>{`
          .send-list, .list-pending { display: none }
          /* Match Tailwind's base layer, where [hidden] uses !important. */
          @layer base {
            body > [hidden]:has(.send-list) {
              display: block !important;
              width: 100%;
              max-width: 72rem;
              margin: 0 auto;
              padding: 0 1rem 2rem;
            }
          }
          body > footer { order: 1 }
        `}</style>
        <details>
          <summary className={buttonStyle}>Send this list</summary>
          {manual}
        </details>
      </noscript>
    </div>
  );
}
