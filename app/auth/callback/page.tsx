// /auth/callback: where Google sign-in lands. Not for search engines.
import type { Metadata } from "next";
import { CallbackHandler } from "./CallbackHandler";

export const metadata: Metadata = { title: "Signing in", robots: { index: false, follow: false } };

export default function CallbackPage() {
  return (
    <main>
      <CallbackHandler />
    </main>
  );
}
