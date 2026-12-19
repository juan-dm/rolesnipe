"use client";
// Finishes sign-in. The Supabase browser client sees ?code=… in the address
// and swaps it for a session (the PKCE exchange); getSession() waits for that
// to finish. Then we go to the page the visitor came from, but only if it is a
// path on our own site (lib/safe-redirect.ts).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NEXT_KEY, safeNextPath } from "../../../lib/safe-redirect";
import { getBrowserClient } from "../../../lib/supabase-browser";

export function CallbackHandler() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const fromAddress = new URLSearchParams(window.location.search).get("next");
    const next = safeNextPath(fromAddress ?? sessionStorage.getItem(NEXT_KEY));
    sessionStorage.removeItem(NEXT_KEY);
    getBrowserClient()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) router.replace(next);
        else setFailed(true);
      });
  }, [router]);

  if (failed) {
    return (
      <p className="text-sm">
        Sign-in didn&apos;t finish.{" "}
        <Link href="/signin" className="underline">
          Try again
        </Link>
        .
      </p>
    );
  }
  return <p className="text-sm opacity-70">Signing you in…</p>;
}
