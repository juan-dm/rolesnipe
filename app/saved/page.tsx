// /saved: your saved jobs and application tracker. Not for search engines.
import type { Metadata } from "next";
import { Suspense } from "react";
import { NewThisWeek } from "./NewThisWeek";
import { SavedView } from "./SavedView";

export const metadata: Metadata = { title: "Saved jobs", robots: { index: false, follow: false } };

export default function SavedPage() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Saved jobs</h1>
      <Suspense fallback={null}>
        <NewThisWeek />
      </Suspense>
      <SavedView />
    </main>
  );
}
