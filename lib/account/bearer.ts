/**
 * Reads the access token out of an "Authorization: Bearer <token>" header.
 * Used by the delete-account route (app/api/account/delete/route.ts). This
 * only splits the header; Supabase checks the token itself. Tested in
 * tests/account/bearer.test.ts.
 */
export function parseBearerToken(header: string | null | undefined): string | null {
  if (!header) return null;
  const match = /^Bearer ([^\s]+)$/.exec(header.trim());
  if (!match || match[1].length > 4096) return null;
  return match[1];
}
