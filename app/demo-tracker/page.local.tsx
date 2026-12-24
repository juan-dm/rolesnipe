// /demo-tracker: the tracker full of made-up jobs, for screenshots and videos.
// Only `npm run dev` has this page. The name ends in .local.tsx, which
// next.config.ts counts as a page on your own computer and never in a build
// (tests/demo-tracker.test.ts).
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { demoCards } from "../../lib/account/demo-cards";
import { DemoBoard } from "./DemoBoard";

export const metadata: Metadata = { title: "Saved jobs", robots: { index: false, follow: false } };

async function Demo() {
  await connection(); // the dates count back from today
  const now = new Date();
  return <DemoBoard cards={demoCards(now)} today={now.toISOString().slice(0, 10)} />;
}

export default function DemoTrackerPage() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="display text-3xl sm:text-4xl">Saved jobs</h1>
      <Suspense fallback={null}>
        <Demo />
      </Suspense>
    </main>
  );
}
