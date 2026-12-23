// /saved: your saved jobs and application tracker, then this week's new roles. Not for search engines.
import type { Metadata } from "next";
import { Suspense } from "react";
import { NewThisWeek } from "./NewThisWeek";
import { SavedView } from "./SavedView";

export const metadata: Metadata = { title: "Saved jobs", robots: { index: false, follow: false } };

export default function SavedPage() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="display text-3xl sm:text-4xl">Saved jobs</h1>
      <SavedView />
      <Suspense fallback={null}>
        <NewThisWeek />
      </Suspense>
    </main>
  );
}
