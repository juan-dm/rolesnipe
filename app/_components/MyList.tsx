"use client";
// Two switches above a list for signed-in people: "Can apply" (leaves out what
// their profile rules out, and if they like, what doesn't say) and "Hide seen".
// The server sends the whole list and the browser hides cards, because which jobs
// someone opened stays in their browser (lib/public/my-list.ts). Signed out: the
// plain list, no switches, and AuthProvider has removed what was remembered.
import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { canCheck, emptyMemory, hiddenJobs, hiddenText, MY_LIST_KEY, readMemory, withSeen, type HiddenReason, type ListJob, type MyListMemory } from "../../lib/public/my-list";
import { useAuth } from "./AuthProvider";
import { ChoiceChip } from "./ChoiceChip";
import { useProfile } from "./ProfileProvider";

const CHANGED = "rolesnipe-my-list";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

/** The browser can refuse local storage. Then nothing is remembered and nothing is hidden. */
function stored(): string | null {
  try {
    return localStorage.getItem(MY_LIST_KEY);
  } catch {
    return null;
  }
}

function change(user: string, edit: (memory: MyListMemory) => MyListMemory) {
  try {
    localStorage.setItem(MY_LIST_KEY, JSON.stringify(edit(readMemory(stored(), user))));
    window.dispatchEvent(new Event(CHANGED));
  } catch {
    // Storage refused: the list stays as it is.
  }
}

const MyListContext = createContext<{ hidden: Map<number, HiddenReason>; open: (id: number) => void }>({ hidden: new Map(), open: () => {} });

/** Give it a `key` that changes with the list, so jobs opened from the last list count as seen in the next. */
export function MyList({ jobs, openId = null, children }: { jobs: ListJob[]; /** The job open beside the list, which counts as seen. */ openId?: number | null; children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const profileState = useProfile();
  const profile = profileState.status === "ready" && canCheck(profileState.profile) ? profileState.profile : null;
  const text = useSyncExternalStore(subscribe, stored, () => null);
  const memory = useMemo(() => (userId ? readMemory(text, userId) : emptyMemory("")), [text, userId]);
  const [since, setSince] = useState(() => Date.now());
  const switches = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (userId && openId !== null) change(userId, (before) => withSeen(before, openId, Date.now()));
  }, [userId, openId]);

  const hidden = useMemo(() => hiddenJobs(jobs, memory, profile, since), [jobs, memory, profile, since]);
  const value = useMemo(
    () => ({ hidden, open: (id: number) => userId && change(userId, (before) => withSeen(before, id, Date.now())) }),
    [hidden, userId],
  );
  const set = (choice: Partial<Pick<MyListMemory, "canApply" | "statedOnly" | "hideSeen">>) => {
    // Pressing a switch looks at the list afresh, so jobs opened a moment ago count as seen.
    setSince(Date.now() + 1);
    if (userId) change(userId, (before) => ({ ...before, ...choice }));
  };

  return (
    <MyListContext value={value}>
      {userId && jobs.length > 0 && (
        <div className="mb-4">
          <div ref={switches} tabIndex={-1} role="group" aria-label="Your list" className="flex flex-wrap items-center gap-2 outline-none">
            {profileState.status === "failed" ? (
              <span className="text-sm text-muted">Couldn&apos;t load your profile, so &ldquo;Can apply&rdquo; is off. Reload the page.</span>
            ) : profileState.status !== "loading" && !profile ? (
              <Link href="/account" className="inline-flex min-h-11 items-center text-sm underline">
                Fill in your profile to see only roles you can apply to
              </Link>
            ) : (
              <ChoiceChip type="checkbox" checked={memory.canApply} onChange={() => set({ canApply: !memory.canApply })}>
                Can apply
              </ChoiceChip>
            )}
            {profile && memory.canApply && (
              <ChoiceChip type="checkbox" checked={memory.statedOnly} onChange={() => set({ statedOnly: !memory.statedOnly })}>
                Hide not stated
              </ChoiceChip>
            )}
            <ChoiceChip type="checkbox" checked={memory.hideSeen} onChange={() => set({ hideSeen: !memory.hideSeen })}>
              Hide seen
            </ChoiceChip>
          </div>
          <p role="status" className="mt-2 text-sm text-muted empty:hidden">
            {hidden.size > 0 && (
              <>
                {hiddenText(hidden)}{" "}
                {hidden.size === jobs.length && "That is every role on this page. "}
                <button
                  type="button"
                  onClick={() => {
                    set({ canApply: false, hideSeen: false });
                    // This button goes away, so keyboard focus moves to the switches.
                    switches.current?.focus();
                  }}
                  className="min-h-11 font-semibold text-foreground underline sm:min-h-0"
                >
                  Show all
                </button>
              </>
            )}
          </p>
        </div>
      )}
      {children}
    </MyListContext>
  );
}

/** One job in the list. `before`: words above it that stay when the job is hidden. */
export function MyListItem({ id, before, children }: { id: number; before?: React.ReactNode; children: React.ReactNode }) {
  const { hidden, open } = useContext(MyListContext);
  const isHidden = hidden.has(id);
  // On list pages the card leads straight to the company's own posting, so following that link is "seen".
  const follow = (event: React.MouseEvent) => {
    if (event.type === "auxclick" && event.button !== 1) return; // 1 is the middle button; a right click only opens a menu
    if ((event.target as Element).closest("a[data-track='apply']")) open(id);
  };
  return (
    <li hidden={isHidden && !before} onClick={follow} onAuxClick={follow}>
      {before}
      {!isHidden && children}
    </li>
  );
}
