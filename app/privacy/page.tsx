import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  const contact = process.env.PRIVACY_CONTACT_EMAIL?.trim();
  return (
    <main className="flex max-w-2xl flex-col gap-5 text-sm leading-relaxed">
      <h1 className="display text-3xl sm:text-4xl">Privacy</h1>
      <p>
        Juan Diaz Moreno runs RoleSnipe. You can browse jobs without signing in.
        To ask about your data, use <Link href="/account#privacy" className="underline">Privacy requests</Link> in your account.
        {contact && <> You can also email <a className="underline" href={`mailto:${contact}`}>{contact}</a>.</>}
      </p>
      <h2 className="text-lg font-medium">Browsing and sharing</h2>
      <p>
        Vercel hosts the site. Vercel and Supabase process technical details such as IP addresses, request times and
        requested URLs to serve pages, investigate errors and protect the service. Searches and filters can appear in
        URLs, browser history and logs. A profile link can include your graduation year, languages and preferred role.
        Anyone you share it with can see those filters. Keep personal details out of searches.
      </p>
      <p>
        Apply opens the employer’s website or its recruiting provider. Their privacy notice applies there.
        Saving a job here does not send an application.
      </p>
      <h2 className="text-lg font-medium">Signing in and saving jobs</h2>
      <p>
        Google sign-in gives Supabase your Google identifier, email, name and profile picture.
        Supabase assigns an account ID. Your browser keeps the session in local storage and temporarily stores
        the return page in session storage. Sign out on shared devices.
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Your optional profile stores graduation year, languages, countries and role preferences to filter jobs.</li>
        <li>Saved jobs include a job ID, title, company, link, status, application date and any notes you enter.
          We record when you save or update data. A saved job can stay in your tracker after the listing closes.</li>
        <li>Other visitors can see a total when at least three people save a job. We do not show who saved it.</li>
      </ul>
      <p>
        Supabase stores account records in Frankfurt, Germany. Access rules keep your profile and tracker private
        from other users. The operator can access records to support accounts and handle requests.
        Providers may process technical data outside the country where you live.
      </p>
      <h2 className="text-lg font-medium">Analytics and job listings</h2>
      <p>
        Product analytics are off. Earlier versions used PostHog in the EU to record page addresses, clicks and visits.
        Signed-in events could include your account ID. An earlier analytics preference may remain in your account.
        Deleting your account does not automatically erase historical PostHog data.
      </p>
      <p>
        We process public job listings using local rules. Earlier listings may include details extracted by Google Gemini. They can be wrong.
        We check your preferences against stored details without sending your account, profile or notes to an AI provider.
      </p>
      <h2 className="text-lg font-medium">Deleting data and exercising your rights</h2>
      <p>
        You can edit your profile and remove saved jobs. We keep account data until you remove it or delete the account.
        Choosing “Delete my account and data” on the <Link className="underline" href="/account">account page</Link> removes
        your sign-in record, profile, saved jobs and notes from the active database. Provider logs and backups can remain
        until their retention periods expire.
      </p>
      <p>
        Before deleting your account, use <Link className="underline" href="/account#privacy">Privacy requests</Link> to
        ask for older analytics to be erased or to request a private reply. We keep your account ID, verified email,
        request type and time separately until we resolve the request, even if you delete your account.
      </p>
      <p>
        You can ask for access, correction, erasure, restriction or a copy of your data, object to processing and
        complain to your local data protection authority. Please avoid posting personal details in public issues.
      </p>
    </main>
  );
}
