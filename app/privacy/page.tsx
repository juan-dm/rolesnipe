// /privacy: what account data we keep, in plain words. Google's sign-in
// consent screen needs this address, so it ships with sign-in.
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <main className="flex max-w-2xl flex-col gap-5 text-sm leading-relaxed">
      <h1 className="text-2xl font-semibold tracking-tight">Privacy</h1>
      <p>You can browse every job on RoleSnipe without an account. An account is only for saving jobs and keeping a profile.</p>

      <h2 className="text-lg font-medium">What Google tells us when you sign in</h2>
      <p>
        We only offer Google sign-in. Google gives our sign-in provider (Supabase) your email address, your name and your profile
        picture. We don&apos;t ask for anything else, and we have no password for you.
      </p>

      <h2 className="text-lg font-medium">What we store</h2>
      <ul className="list-disc pl-5">
        <li>Your profile, if you fill it in: graduation year, languages, countries and role families.</li>
        <li>Your saved jobs: the job&apos;s title, company and link, plus the status, date and notes you add.</li>
      </ul>

      <h2 className="text-lg font-medium">Where, and who can read it</h2>
      <p>
        It is stored in Supabase, in Frankfurt (EU). The database only lets you read and change your own rows (row level security),
        so other signed-in users can&apos;t see your profile, saved jobs or notes. Your sign-in session is kept in your
        browser&apos;s storage, not in a cookie.
      </p>

      <h2 className="text-lg font-medium">AI</h2>
      <p>No account data goes to Gemini or to any other AI. The AI only reads public job postings.</p>

      <h2 className="text-lg font-medium">Analytics</h2>
      <p>
        We count visits with PostHog (EU servers), without cookies and without storing anything in your browser. It records the
        address of each page you open, including the filters in a shared list&apos;s link, but not your name or email.
      </p>
      <p>
        If you are signed in, we also tell PostHog your account&apos;s random user id (a code like 3f2a…, not your email, name or
        anything from your profile) each time you open a page. We do that to count how many people come back week after week.
        We don&apos;t send your saved jobs, notes or profile, but the pages you open and the buttons you click are tied to that
        id. You can switch this off with &ldquo;Allow product analytics&rdquo; on your{" "}
        <Link href="/account" className="underline">account page</Link> (it is on by default). Off, we send no id and PostHog
        stops receiving your events, except the first page view of each page load, which goes out anonymously before your browser
        has checked who is signed in, as for any visitor. When you sign out, the id is forgotten in your browser. Deleting your account stops it, but does not remove events
        PostHog already holds; those carry only the random id.
      </p>

      <h2 className="text-lg font-medium">Who else handles it</h2>
      <p>
        Google runs the sign-in. Supabase stores your account and data. Vercel hosts the site and keeps ordinary server logs of
        requests.
      </p>

      <h2 className="text-lg font-medium">Deleting your data</h2>
      <p>
        On your <Link href="/account" className="underline">account page</Link>, press &ldquo;Delete my account and data&rdquo;. It
        removes your account, profile and saved jobs at once.
      </p>

      <h2 className="text-lg font-medium">Contact</h2>
      <p>
        Questions: open an issue at{" "}
        <a href="https://github.com/juan-dm/rolesnipe/issues" className="underline" rel="noopener noreferrer">
          github.com/juan-dm/rolesnipe/issues
        </a>
        .
      </p>
    </main>
  );
}
