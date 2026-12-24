/**
 * The go-public switch. This file has no imports so next.config.ts can read it.
 *
 * INDEXABLE = false (today): every page says noindex (meta tag in
 * app/layout.tsx and X-Robots-Tag header in next.config.ts), robots.txt blocks
 * all crawlers (app/robots.ts) and the sitemap is empty (app/sitemap.ts).
 *
 * To go public, change ONLY this to `true`. It then flips:
 *   1. the robots meta tag to index, follow;
 *   2. the X-Robots-Tag header: removed;
 *   3. robots.txt: allows everything and points at /sitemap.xml;
 *   4. the sitemap: lists every page.
 * Then follow the "To go public" list in docs/decisions.md.
 */
export const INDEXABLE = true;

/** The public address, without a trailing slash. Canonical URLs and the sitemap are built from it. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://rolesnipe.vercel.app").replace(/\/+$/, "");

/** The address the site started on. Links to it are out there, so it has to keep working after a move. */
export const FIRST_HOST = "rolesnipe.vercel.app";

/** Every host that is the live site, now or before: for counting visits across a move. */
export function liveHosts(siteUrl = SITE_URL): string[] {
  return [...new Set([new URL(siteUrl).host, FIRST_HOST])];
}

/**
 * Sends every page of the first address to the same page on the new one. Empty
 * until NEXT_PUBLIC_SITE_URL holds a new address. /api is left out: Vercel runs
 * the crawl and classify schedules there and may call them on the first address.
 */
export function movedRedirects(siteUrl = SITE_URL) {
  if (new URL(siteUrl).host === FIRST_HOST) return [];
  return [{
    source: "/:path((?!api/).*)",
    has: [{ type: "host" as const, value: FIRST_HOST.replaceAll(".", "\\.") }],
    destination: `${siteUrl}/:path`,
    permanent: true,
  }];
}
