/**
 * "Allow product analytics" setting. Stored in the person's own Supabase
 * account (user_metadata.analytics_allowed), so it follows them across devices
 * and needs no database migration. On by default: only an explicit `false`
 * turns it off. Anything else (missing, null, a string) counts as on.
 * Tested in tests/analytics-consent.test.ts. docs/decisions.md, "Step 7: analytics toggle".
 */
export const ANALYTICS_KEY = "analytics_allowed";

/** True unless the person switched analytics off. Accepts a Supabase user (or anything with user_metadata). */
export function analyticsAllowed(user: { user_metadata?: Record<string, unknown> | null } | null | undefined): boolean {
  return user?.user_metadata?.[ANALYTICS_KEY] !== false;
}
