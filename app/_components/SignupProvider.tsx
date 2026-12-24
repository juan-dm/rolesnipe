"use client";
// Two moments of saving a job while signed out, shared by every Save button:
//   1. before Google: `ask` opens the sign-up panel for a job;
//   2. after Google: /auth/callback saves the job and calls `land`; the Save
//      button of that job then scrolls itself into view and says how it went.
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ComponentType } from "react";
import type { PendingSave } from "../../lib/account/pending-save";
import { safeNextPath } from "../../lib/safe-redirect";
import { useAuth } from "./AuthProvider";

type PanelProps = { job: PendingSave; returnTo: string; onClose: () => void };
/** The job someone was brought back to, whether it was saved, and whether it's the first one they saved. */
export type Landing = { jobId: number; saved: boolean; first: boolean };

type Signup = {
  ask: (job: PendingSave, returnTo: string) => void;
  landing: Landing | null;
  land: (landing: Landing) => void;
  /** The first button to call this for the landed job gets true; a job can be on the page twice (card and details). */
  takeLanding: (jobId: number) => boolean;
};

const SignupContext = createContext<Signup | null>(null);

export function useSignup(): Signup {
  const value = useContext(SignupContext);
  if (!value) throw new Error("useSignup must be used inside <SignupProvider>");
  return value;
}

const loadPanel = () => import("./SignupPanel");
/** Fetches the panel's code early, when someone is about to press Save. A failure shows up in `ask`. */
export const preloadPanel = () => void loadPanel().catch(() => {});

/** How long a landing waits for its job to appear. The job may have closed meanwhile. */
const LANDING_MS = 10_000;

export function SignupProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const [asked, setAsked] = useState<Omit<PanelProps, "onClose"> | null>(null);
  const [Panel, setPanel] = useState<ComponentType<PanelProps> | null>(null);
  const [landing, setLanding] = useState<Landing | null>(null);
  const waiting = useRef<Landing | null>(null);

  // Signed in from another tab while the panel was open: there is nothing left to ask.
  if (user && asked) setAsked(null);

  const ask = useCallback((job: PendingSave, returnTo: string) => {
    loadPanel().then(
      (module) => {
        setPanel(() => module.SignupPanel);
        setAsked({ job, returnTo });
      },
      // The panel's code didn't arrive (bad connection): the plain sign-in page still works.
      () => router.push(`/signin?${new URLSearchParams({ next: safeNextPath(returnTo) })}`),
    );
  }, [router]);

  const land = useCallback((next: Landing) => {
    waiting.current = next;
    setLanding(next);
    setTimeout(() => {
      if (waiting.current !== next) return;
      waiting.current = null;
      setLanding(null);
    }, LANDING_MS);
  }, []);

  const takeLanding = useCallback((jobId: number) => {
    if (waiting.current?.jobId !== jobId) return false;
    waiting.current = null;
    setLanding(null);
    return true;
  }, []);

  const value = useMemo(() => ({ ask, landing, land, takeLanding }), [ask, landing, land, takeLanding]);
  return (
    <SignupContext.Provider value={value}>
      {children}
      {Panel && asked && !user && <Panel {...asked} onClose={() => setAsked(null)} />}
    </SignupContext.Provider>
  );
}
