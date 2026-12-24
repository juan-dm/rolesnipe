/**
 * The one question after a person's first save: where did you hear about us?
 * Fixed answers, no typing. Each answer is its own anonymous count
 * (lib/analytics.ts), so nothing else is sent with it. No React and no browser
 * calls here: tested in tests/account/heard-from.test.ts.
 */
export const HEARD_FROM = [
  { key: "heard_search", label: "Google or another search" },
  { key: "heard_ai", label: "ChatGPT or another AI" },
  { key: "heard_friend", label: "A friend" },
  { key: "heard_group", label: "A WhatsApp or Telegram group" },
  { key: "heard_linkedin", label: "LinkedIn" },
  { key: "heard_reddit", label: "Reddit" },
  { key: "heard_video", label: "Instagram, TikTok or YouTube" },
  { key: "heard_university", label: "My university" },
  { key: "heard_other", label: "Somewhere else" },
] as const;

export type HeardFrom = (typeof HEARD_FROM)[number]["key"];

/** Local storage key: set when the question is shown, so this browser asks once. */
export const HEARD_ASKED_KEY = "rolesnipe-heard-asked";

/** The browser event that carries the answer to instrumentation-client.ts. */
export const HEARD_FROM_ANSWERED = "rolesnipe:heard-from";

/**
 * True when the account was made by this very sign-in: Supabase then writes both
 * times within seconds of each other. Both come from its clock, not the visitor's.
 */
export function isNewAccount(user: { created_at?: string; last_sign_in_at?: string }): boolean {
  const gap = Date.parse(user.last_sign_in_at ?? "") - Date.parse(user.created_at ?? "");
  return Number.isFinite(gap) && gap < 60_000;
}
