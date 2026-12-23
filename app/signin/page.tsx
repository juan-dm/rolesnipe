// /signin: what an account gives you and one button. Not for search engines.
import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton } from "../_components/GoogleButton";
import { SignupBenefits } from "../_components/SignupBenefits";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function SignInPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 sm:py-8">
      <h1 className="display text-balance text-4xl sm:text-5xl">
        Keep track of your <span className="serif text-[1.1em]">roles</span>
      </h1>
      <div className="flex flex-col gap-6 rounded-3xl border border-rule bg-surface p-5 shadow-[0_30px_70px_-45px_rgba(22,25,26,0.5)] sm:p-7">
        <SignupBenefits />
        <GoogleButton />
      </div>
      <p className="text-sm text-muted">
        Free, and there is no password to make. You can search and browse without an account. What we store is on the{" "}
        <Link href="/privacy" className="underline">
          privacy page
        </Link>
        .
      </p>
    </main>
  );
}
