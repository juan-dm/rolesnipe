/**
 * After sign-in we send the visitor back to the page they came from. That
 * address travels through the browser, so someone could craft one that points
 * at another site ("//evil.test", "https://evil.test") and use our sign-in as a
 * trampoline. This function accepts only a path on our own site and falls
 * back to "/" for anything else. Tested in tests/account/safe-redirect.test.ts.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next) return "/";
  // Must start with exactly one "/": "//host" is a protocol-relative address
  // to another site; "https://host" and "javascript:" don't start with "/".
  if (!next.startsWith("/") || next.startsWith("//")) return "/";
  // Backslashes (browsers treat "/\host" like "//host") and control
  // characters (tabs and newlines inside an address are stripped by browsers).
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return "/";
  return next;
}

/** sessionStorage key that carries the return page from /signin to /auth/callback. */
export const NEXT_KEY = "rolesnipe:next";
