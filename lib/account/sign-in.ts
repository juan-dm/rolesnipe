/**
 * Starts the Google sign-in, from wherever it is offered. Supabase sends the
 * visitor to Google, then back to /auth/callback. What to do after that waits in
 * sessionStorage, so the return address Google and Supabase see stays one fixed
 * address. Only for client components.
 */
import { NEXT_KEY, safeNextPath } from "../safe-redirect";
import { getBrowserClient } from "../supabase-browser";
import { PENDING_SAVE_KEY, writePendingSave, type PendingSave } from "./pending-save";

/** `next`: the page to return to. `job`: the job to save on return. Answers false if sign-in couldn't start. */
export async function startGoogleSignIn(next: string | null, job: PendingSave | null): Promise<boolean> {
  try {
    sessionStorage.setItem(NEXT_KEY, safeNextPath(next));
    // A plain sign-in clears the job of an earlier attempt that was given up, so it isn't saved now.
    if (job) sessionStorage.setItem(PENDING_SAVE_KEY, writePendingSave(job));
    else sessionStorage.removeItem(PENDING_SAVE_KEY);
    const { error } = await getBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: { prompt: "select_account" },
      },
    });
    return !error;
  } catch {
    return false; // browser storage is blocked, or the request failed
  }
}
