"use client";
// Starts the Google sign-in. Supabase sends the visitor to Google, then back to
// /auth/callback. The page to return to ("next") is kept in sessionStorage so
// the return address Google/Supabase see stays one fixed address.
import { useState } from "react";
import { NEXT_KEY, safeNextPath } from "../../lib/safe-redirect";
import { getBrowserClient } from "../../lib/supabase-browser";

export function SignInButton() {
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setError(null);
    sessionStorage.setItem(NEXT_KEY, safeNextPath(new URLSearchParams(window.location.search).get("next")));
    const { error } = await getBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) setError("Sign-in didn't start. Try again.");
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={() => void signIn()} className="rounded bg-foreground px-4 py-2 text-sm font-medium text-background">
        Sign in with Google
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
