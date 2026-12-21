"use client";
// Tells HomeMotion that a streamed part of the page has finished hydrating.
// Why: GSAP edits the page's elements directly (counts, transforms). If it runs
// before React has hydrated the part it edits, React sees text and styles that
// differ from the server's HTML and logs a hydration mismatch. So each streamed
// part renders <HydrationMark name="..."/>, and HomeMotion waits for all of them.
import { useEffect, useSyncExternalStore } from "react";

const EVENT = "rolesnipe:hydrated";
const done = new Set<string>();

/** Renders nothing; once its part of the page has hydrated it records its name. */
export function HydrationMark({ name }: { name: string }) {
  useEffect(() => {
    done.add(name);
    window.dispatchEvent(new Event(EVENT));
  }, [name]);
  return null;
}

const subscribe = (notify: () => void) => {
  window.addEventListener(EVENT, notify);
  return () => window.removeEventListener(EVENT, notify);
};

/** True once every named part has hydrated (always false on the server). */
export function useHydrated(names: string[]): boolean {
  return useSyncExternalStore(
    subscribe,
    () => names.every((n) => done.has(n)),
    () => false,
  );
}
