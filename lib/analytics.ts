/**
 * Tells PostHog who is signed in, by Supabase user id only: no email, no name,
 * no profile fields (we send no properties at all). PostHog runs with no
 * cookies and no browser storage (instrumentation-client.ts), so the id lives
 * in memory and is set again on every page load of a signed-in visitor.
 * Anonymous visitors are untouched. Browser only.
 *
 * Why also send "signed_in_visit": the page view is sent before the sign-in
 * is read from the browser, so it is still anonymous. This event comes right
 * after identify and belongs to the person; the weekly-active-users and
 * retention charts use it.
 */
import posthog from "posthog-js";
import { analyticsId } from "./analytics-id";

/** Called on each page load where someone is signed in. Does nothing if PostHog isn't running (no key) or the id isn't a UUID. */
export function identifySignedIn(userId: string): void {
  const id = analyticsId(userId);
  if (!id || !posthog.__loaded) return;
  posthog.identify(id);
  posthog.capture("signed_in_visit");
}

/** Called when the person signs out: forget the id, so the next visitor on this browser is anonymous again. */
export function forgetSignedIn(): void {
  if (!posthog.__loaded) return;
  posthog.reset();
}
