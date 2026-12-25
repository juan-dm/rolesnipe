/**
 * The weekly email "New for you" (docs/roadmap.md, B2): when one is written, for
 * which jobs, and what it says. Plain functions: nothing here reads a database
 * or sends anything. Tested in tests/account/weekly-email.test.ts, and
 * `npm run email-preview` writes one for a made-up person. Sending is B3.
 *
 * Everything a visitor can see of it stays hidden until it really sends. Turning
 * it on: apply supabase/migrations/20261225020000_email_settings.sql, set
 * NEXT_PUBLIC_WEEKLY_EMAIL=1 and redeploy.
 */
import { formatDate, LANGUAGE_NAMES, LEVEL_LABELS, type PublicJob } from "../public/jobs";
import { SITE_URL } from "../public/site";
import { matchProfile, profileIsEmpty } from "./new-for-you";
import { PROFILE_COUNTRIES, type Profile } from "./profile";

// Read at build time: a NEXT_PUBLIC_ value is written into the browser code.
export const WEEKLY_EMAIL_ON = process.env.NEXT_PUBLIC_WEEKLY_EMAIL === "1";

/** Tuesday (UTC), always. */
export const EMAIL_WEEKDAY = 2;
/** This many new jobs are worth an email. */
export const ENOUGH_JOBS = 3;
/** After this many days without one, a single new job is enough. */
export const QUIET_DAYS = 14;
/** With their details. The others follow as a plain list of links. */
export const JOBS_SHOWN = 6;
/** Then it stops: some weeks we add many companies at once. */
export const JOBS_LISTED = 40;
/**
 * A job is public only once the hourly run has read it, some time after we first
 * saw it. Jobs from the last hours before an email wait for the next one, so
 * none falls between the two.
 */
const LAG_MS = 6 * 3_600_000;

export type Reader = {
  profile: Profile;
  /** Jobs they saved, so already know. */
  savedJobIds: ReadonlySet<number>;
  /** When they turned the email on, or null while it is off. */
  weeklySince: string | null;
  lastSentAt: string | null;
  /** The code in their stop link (email_settings.stop_code). */
  stopCode: string;
};

export type Email = { subject: string; html: string; text: string; headers: Record<string, string> };

const day = (moment: Date | string) => new Date(moment).toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/** The new jobs to write to this person about today, newest first. Empty: no email today. */
export function jobsForEmail(reader: Reader, jobs: PublicJob[], now: Date): PublicJob[] {
  const { profile, weeklySince, lastSentAt } = reader;
  // An empty profile fits every job on the site, which isn't "for you".
  if (weeklySince === null || now.getUTCDay() !== EMAIL_WEEKDAY || profileIsEmpty(profile)) return [];
  const today = day(now);
  if (lastSentAt !== null && daysBetween(day(lastSentAt), today) < 7) return [];

  // New since the last email, or since they turned it on (again).
  const turnedOn = Date.parse(weeklySince);
  const lastSent = lastSentAt === null ? 0 : Date.parse(lastSentAt);
  const since = Math.max(turnedOn, lastSent);
  const from = Math.max(turnedOn, lastSent - LAG_MS);
  const fresh = matchProfile(jobs, profile, today).filter((job) => {
    const seen = Date.parse(job.first_seen_at);
    return seen > from && seen <= now.getTime() - LAG_MS && !reader.savedJobIds.has(job.id);
  });
  const quiet = daysBetween(day(new Date(since)), today) >= QUIET_DAYS;
  return fresh.length >= ENOUGH_JOBS || quiet ? fresh : [];
}

/** Job titles come from companies' feeds: shown as text, never as HTML. */
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);
}
/** One line: a line break in a subject could add an email header. */
const oneLine = (text: string) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").trim();
const cut = (text: string, length: number) => (text.length <= length ? text : `${text.slice(0, length - 1).trimEnd()}…`);

/** Marks the visit as coming from this email, the same for everyone. It says nothing about who. */
const FROM_EMAIL = "utm_source=weekly_email";

/** Up to three cities. For more, the countries, their own ones if they chose any: "Paris, Zurich and more" doesn't say it is in Spain too. */
function placeOf(job: PublicJob, wanted: string[]): string | null {
  if (job.cities.length <= 3) return job.cities.join(", ") || job.location;
  const theirs = job.countries.filter((code) => wanted.includes(code));
  const names = (theirs.length > 0 ? theirs : job.countries).map((code) => PROFILE_COUNTRIES.find((country) => country.code === code)?.name ?? code);
  return `several places, including ${names.join(" and ")}`;
}

function jobLines(job: PublicJob, wanted: string[]): { title: string; company: string; url: string; facts: string } {
  const asks = job.languages_required.map((code) => LANGUAGE_NAMES[code] ?? code.toUpperCase());
  return {
    title: oneLine(job.title),
    company: oneLine(job.company_name),
    url: `${SITE_URL}/search?job=${job.id}&${FROM_EMAIL}`,
    facts: oneLine(
      [
        job.company_name,
        LEVEL_LABELS[job.level],
        placeOf(job, wanted),
        asks.length > 0 && `asks for ${asks.join(" and ")}`,
        job.deadline && `apply by ${formatDate(job.deadline)}`,
      ]
        .filter(Boolean)
        .join(" · "),
    ),
  };
}

/** The email for these jobs (at least one). Works without images, and counts neither opens nor clicks by person. */
export function renderWeeklyEmail(jobs: PublicJob[], { profile, stopCode, lastSentAt }: Pick<Reader, "profile" | "stopCode" | "lastSentAt">): Email {
  const count = `${jobs.length} new ${jobs.length === 1 ? "role" : "roles"}`;
  const lines = jobs.slice(0, JOBS_LISTED).map((job) => jobLines(job, profile.countries));
  const shown = lines.slice(0, JOBS_SHOWN);
  const others = lines.slice(JOBS_SHOWN);
  const rest = jobs.length - lines.length;
  const stopQuery = `code=${encodeURIComponent(stopCode)}`;
  const stopPage = `${SITE_URL}/stop-email?${stopQuery}`;
  const account = `${SITE_URL}/account?${FROM_EMAIL}`;
  const newest = `${SITE_URL}/search?sort=newest&${FROM_EMAIL}`;
  const intro = `${jobs.length === 1 ? "This role is" : "These roles are"} new since ${lastSentAt === null ? "you turned this email on" : "we last wrote"}, and nothing in ${jobs.length === 1 ? "it" : "them"} rules out your profile.`;
  const care = "We read these details from the adverts with simple rules, and they can be wrong. Check the advert before you apply.";
  const why = "You get this because you turned on the weekly email at RoleSnipe. We send one a week at most, and none when there is nothing new.";

  const link = (href: string, label: string) => `<a href="${escapeHtml(href)}" style="color:#0f4b52">${escapeHtml(label)}</a>`;
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${count} for you</title></head>
<body style="margin:0;background:#eef2ef;color:#0e2a2e;font:16px/1.5 Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 20px;font-weight:bold">rolesnipe</p>
<h1 style="margin:0 0 8px;font-size:26px;line-height:1.2">${count} for you</h1>
<p style="margin:0 0 20px">${intro}</p>
${shown
  .map(
    (job) => `<div style="margin:0 0 10px;padding:14px 16px;background:#fbfcfb;border:1px solid #cdd8d4;border-radius:12px">
<a href="${escapeHtml(job.url)}" style="color:#0e2a2e;font-weight:bold;font-size:17px">${escapeHtml(job.title)}</a>
<div style="margin-top:4px;color:#3a4f53;font-size:14px">${escapeHtml(job.facts)}</div>
</div>`,
  )
  .join("\n")}
${others.length > 0 ? `<p style="margin:20px 0 6px;font-weight:bold">Also new</p>\n<ul style="margin:0;padding-left:20px;font-size:15px">\n${others.map((job) => `<li style="margin:0 0 6px">${link(job.url, job.title)}, ${escapeHtml(job.company)}</li>`).join("\n")}\n</ul>\n` : ""}${rest > 0 ? `<p style="margin:16px 0">And ${rest} more. ${link(newest, "See the newest roles on RoleSnipe")}</p>\n` : ""}<p style="margin:20px 0 0;color:#3a4f53;font-size:14px">${care}</p>
<hr style="margin:24px 0 16px;border:0;border-top:1px solid #cdd8d4">
<p style="margin:0;color:#3a4f53;font-size:13px">${why} ${link(stopPage, "Stop this email")} or ${link(account, "change your profile")}.</p>
</div>
</body>
</html>
`;
  const text = [
    `${count} for you`,
    intro,
    ...shown.map((job) => `${job.title}\n${job.facts}\n${job.url}`),
    ...(others.length > 0 ? [`Also new\n${others.map((job) => `${job.title}, ${job.company}\n${job.url}`).join("\n")}`] : []),
    ...(rest > 0 ? [`And ${rest} more. The newest roles: ${newest}`] : []),
    care,
    `--\n${why}\nStop this email: ${stopPage}\nChange your profile: ${account}\n`,
  ].join("\n\n");

  return {
    subject: cut(`${count} for you: ${shown[0].title} at ${shown[0].company}`, 90),
    html,
    text,
    // The mail app's own "Unsubscribe" button: one press, no page (RFC 8058).
    headers: {
      "List-Unsubscribe": `<${SITE_URL}/api/stop-email?${stopQuery}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

/** The code from a stop link, or null when it can't be one. */
export function parseStopCode(value: string | null): string | null {
  return value && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : null;
}
