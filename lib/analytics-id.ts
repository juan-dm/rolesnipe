/**
 * The only thing we tell PostHog about a signed-in person is their Supabase
 * user id: a random UUID that says nothing about who they are. This check is
 * the guard: anything that isn't a UUID (an email address, say) is refused,
 * so a future mistake can't send personal details as the id.
 * Tested in tests/analytics-id.test.ts. docs/decisions.md, "Step 7: PostHog identify".
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The id to give PostHog, or null if it isn't a plain UUID. */
export function analyticsId(userId: string | null | undefined): string | null {
  return userId && UUID.test(userId) ? userId.toLowerCase() : null;
}
