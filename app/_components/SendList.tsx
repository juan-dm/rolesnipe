"use client";

import { useEffect, useState } from "react";
import { SITE_URL } from "../../lib/public/site";

/**
 * One tap copies the address of the list on the page, ready to paste in a chat.
 * `href` is a public address with filters only (lib/public/list-address.ts).
 */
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

  return (
    <div className="min-w-0">
      <button
        type="button"
        className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90"
        onClick={copy}
      >
        {/* The words change in place, so the list below doesn't move. */}
        {status === "copied" ? "Link copied" : <>Send this list<span className="sr-only"> by copying the link</span></>}
      </button>
      <span className="sr-only" aria-live="polite">
        {status === "copied" && "Link copied"}
      </span>
      {status === "manual" && (
        <label className="mt-2 block text-sm">
          <span role="alert">We couldn&apos;t copy it for you. Copy this link:</span>
          <input
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            className="mt-1 block min-h-11 w-full rounded-lg border border-foreground/40 bg-surface px-3 text-base"
          />
        </label>
      )}
    </div>
  );
}
