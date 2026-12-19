// /signin: one button, "Sign in with Google". Not for search engines.
import type { Metadata } from "next";
import Link from "next/link";
import { SignInButton } from "./SignInButton";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function SignInPage() {
  return (
    <main className="flex max-w-md flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="text-sm opacity-80">
        Sign in to save jobs, track your applications and keep a profile. We use Google sign-in only, so there is no
        password to make. See what we store on the <Link href="/privacy" className="underline">privacy page</Link>.
      </p>
      <SignInButton />
    </main>
  );
}
