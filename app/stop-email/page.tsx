// /stop-email?code=…: where "Stop this email" in the weekly email leads. One
// button, no sign-in (app/api/stop-email/route.ts). Not for search engines.
import type { Metadata } from "next";
import { StopEmail } from "./StopEmail";

export const metadata: Metadata = { title: "Stop the weekly email", robots: { index: false, follow: false } };

export default function StopEmailPage() {
  return (
    <main className="flex max-w-2xl flex-col gap-5">
      <h1 className="display text-3xl sm:text-4xl">Stop the weekly email</h1>
      <StopEmail />
    </main>
  );
}
