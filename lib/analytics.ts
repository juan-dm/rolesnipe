// Last stop before PostHog sends an event (the `before_send` hook in instrumentation-client.ts).
// RoleSnipe counts page views, searches, Apply clicks, three steps of signing up and the answer to one
// question. Everything else is dropped, every URL loses its query, and a count never carries what was
// typed or which job it was.
import type { CaptureResult } from "posthog-js";
import { HEARD_FROM, type HeardFrom } from "./account/heard-from";

// Properties never sent: person data, words typed into a search engine, and the ad click ids
// posthog-js copies from the address. Campaign tags (utm_source and so on) are kept: they say
// which post or list a visit came from, not who came, and /privacy mentions them.
const DROPPED = [
  "$set", "$set_once", "$unset", // person data
  "ph_keyword",
  "gclid", "gclsrc", "dclid", "gbraid", "wbraid", "fbclid", "msclkid", "twclid", "li_fat_id", "igshid",
  "ttclid", "rdt_cid", "epik", "qclid", "sccid", "ScCid", "SsCid", "sscid", "oppref", "bfcid", "irclid", "_kx",
];

// Cut "?query" and "#hash" off a web address. Anything else ("$direct", a path) stays as it is.
function stripUrl(value: string): string {
  return /^https?:\/\//i.test(value) ? value.split(/[?#]/)[0] : value;
}

// The one-time sign-in code comes back to /auth/callback, so page views there never leave the browser.
// signup_done happens there and does: like any count, it loses the query that holds the code.
function isAuthCallback(properties: Record<string, unknown>): boolean {
  const url = String(properties.$current_url ?? properties.$pathname ?? "");
  const path = url.replace(/^https?:\/\/[^/]*/i, "").split(/[?#]/)[0];
  return path === "/auth/callback" || path.startsWith("/auth/callback/");
}

/**
 * The things counted besides page views (sent by instrumentation-client.ts). signup_panel: the sign-up
 * panel opened. signup_continue: "Continue with Google" was pressed in it. signup_done: a new account came
 * back from Google. heard_…: one count for each answer to "Where did you hear about us?".
 */
export const COUNTED = ["search", "apply_click", "signup_panel", "signup_continue", "signup_done", ...HEARD_FROM.map((answer) => answer.key)] as const;
/** The browser event the sign-up panel sends to the page when it opens. It carries nothing. */
export const SIGNUP_PANEL_SEEN = "rolesnipe:signup-panel-seen";
/** The browser event /auth/callback sends when the person who came back has a new account. It carries nothing. */
export const SIGNUP_DONE = "rolesnipe:signup-done";
/** The answer to "Where did you hear about us?", or null for anything that isn't one of ours. */
export function heardFrom(value: unknown): HeardFrom | null {
  return HEARD_FROM.find((answer) => answer.key === value)?.key ?? null;
}
const isCounted = (name: string) => (COUNTED as readonly string[]).includes(name);

// PostHog's own properties start with "$"; these are the only others a count may carry.
const PLAIN_ALLOWED = /^(token|distinct_id|utm_(source|medium|campaign|content|term))$/;

// Returns a cleaned copy of the event, or null when it must not be sent. Never changes its input.
export function anonymizeEvent(event: CaptureResult | null): CaptureResult | null {
  if (!event || !event.properties) return null;
  if (event.event !== "$pageview" && !isCounted(event.event)) return null;
  if (isAuthCallback(event.properties) && event.event !== "signup_done") return null;

  // Copy every property except those, stripping the query and hash from URL values.
  // Kept on purpose, because PostHog's cookieless counting needs them on its server:
  // token, distinct_id (the fixed "$posthog_cookieless" placeholder), $cookieless_mode,
  // $config_defaults, $host (the hash includes the hostname) and $raw_user_agent. The server
  // hashes them with the IP address and a daily salt (posthog.com/tutorials/cookieless-tracking).
  const properties: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(event.properties)) {
    if (DROPPED.includes(key)) continue;
    if (isCounted(event.event) && !key.startsWith("$") && !PLAIN_ALLOWED.test(key)) continue;
    properties[key] = typeof value === "string" ? stripUrl(value) : value;
  }
  // The same person data can also sit on the event itself: drop it there too.
  const { $set, $set_once, $unset, ...rest } = event;
  void $set; void $set_once; void $unset;
  return { ...rest, properties };
}
