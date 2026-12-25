import { WEEKLY_EMAIL_ON } from "../../lib/account/weekly-email";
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
        Supabase assigns an account ID. Your browser keeps the session in local storage. While you sign in,
        it also keeps the page to return to in session storage and, if you pressed Save, the job to save for you.
        Both are removed once you are signed in and back on your page, or when you close the tab. Sign out on shared devices.
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Your optional profile stores graduation year, languages, countries and role preferences to filter jobs.</li>
        <li>Saved jobs include a job ID, title, company, link, status, application date and any notes you enter.
          We record when you save or update data. A saved job can stay in your tracker after the listing closes.</li>
        <li>We count how many people save a job for the first time each week, and how many come back to save in a later
          week. We work this out from the saved jobs above and look only at the totals.</li>
        <li>While you are signed in, we record that you used RoleSnipe that week: your account ID and the week, once a
          week. Not when, how often or what you looked at. We use it only to count how many people come back. Each
          record is deleted after 12 weeks, or with your account.</li>
        <li>Other visitors can see a total when at least three people save a job. We do not show who saved it.</li>
        {WEEKLY_EMAIL_ON && (
          <li>If you turn on the weekly email, our server compares your profile and saved jobs with new listings once a week
            and writes to the email address of your Google account. We store whether it is on, since when, when the last
            one went out, and a random code for your stop link. We don’t record whether you open it. Its links to jobs say
            that a visit came from the email, not from whom. The link to stop it carries your code, so it works without
            signing in. It is off until you turn it on. Turn it off in your account or with the link in every email. The
            record itself goes with your account.</li>
        )}
      </ul>
      <p>
        Supabase stores account records in Frankfurt, Germany. Access rules keep your profile and tracker private
        from other users. The operator can access records to support accounts and handle requests.
        Providers may process technical data outside the country where you live.
      </p>
      <h2 className="text-lg font-medium">Analytics and job listings</h2>
      <p>
        We count page views, searches, Apply clicks and two sign-up steps with PostHog, on servers in the EU. It sets no cookies and stores
        nothing in your browser. We send no account ID, name, email or filters, and no other clicks. A search is counted without the words you
        typed. An Apply click, on any link that opens a job on the employer’s site, is counted without saying which
        job. The two sign-up steps are: the panel that opens when you press Save while signed out was shown, and its
        “Continue with Google” button was pressed. Neither says who you are or which job you were saving. Each count records the path of the page you were on, without its query string or anything after a #, and
        the same goes for the page you came from. If the link you followed has a campaign tag, such as utm_source, we record that too.
      </p>
      <p>
        Each count also carries your browser, operating system, screen size, language and time zone, and PostHog
        receives your IP address, as any website does. To count visitors without cookies, its servers combine the IP
        address, browser type, site name and a random value that changes every day, and keep only the result, which
        cannot be turned back into your IP address. PostHog drops the IP address itself and does not work out your
        location from it. So the same person can count as a new visitor each day, and two people on the same network
        with the same browser can count as one.
        PostHog describes this on its <a className="underline" href="https://posthog.com/docs/privacy/data-collection">data collection</a> page.
      </p>
      <p>
        Earlier versions also sent clicks and, for signed-in users, your account ID to PostHog. An earlier analytics
        preference may remain in your account. Deleting your account does not automatically erase those older PostHog
        records; use “Request deletion of older analytics” under Privacy requests.
      </p>
      <p>
        We process public job listings using local rules. Earlier listings may include details extracted by Google Gemini. They can be wrong.
        We check your preferences against stored details without sending your account, profile or notes to an AI provider.
      </p>
      <h2 className="text-lg font-medium">Deleting data and exercising your rights</h2>
      <p>
        You can edit your profile and remove saved jobs. We keep account data until you remove it or delete the account.
        Choosing “Delete my account and data” on the <Link className="underline" href="/account">account page</Link> removes
        your sign-in record, profile, saved jobs, notes and weekly activity{WEEKLY_EMAIL_ON && ", and the weekly email’s settings,"} from the active database. Provider logs and backups can remain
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
