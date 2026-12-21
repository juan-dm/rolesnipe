/**
 * Finds a company's logo on its hosted job-board page (Greenhouse, Lever, Ashby,
 * Personio, Recruitee, Teamtailor). Plain functions, no network: tested in
 * tests/logos/boards.test.ts.
 */
import { parse } from "node-html-parser";

export type BoardAts = "greenhouse" | "lever" | "ashby" | "personio" | "recruitee" | "teamtailor";

/** The candidate-facing board page for a company on each platform. */
export function boardPageUrl(ats: string, boardId: string): string | null {
  const id = encodeURIComponent(boardId);
  switch (ats) {
    case "greenhouse":
      return `https://job-boards.greenhouse.io/${id}`;
    case "lever":
      return `https://jobs.lever.co/${id}`;
    case "ashby":
      return `https://jobs.ashbyhq.com/${id}`;
    case "personio":
      return `https://${id}.jobs.personio.de/`;
    case "recruitee":
      return `https://${id}.recruitee.com/`;
    case "teamtailor":
      return `https://${id}.teamtailor.com/`;
    default:
      return null;
  }
}

// Marks of the job-board platform itself ("Powered by Personio", the Lever footer): never the company's logo.
const PLATFORM_MARK = /powered by|brandmark|footer-logo|\/img\/lever-logo|ashby[-_ ]?logo|greenhouse[-_ ]?logo|cdn_assets|personio\.de\/(?:rebrand|build)/i;

export type BoardLogo = { url: string; why: "img-logo" | "json-logo" | "og-logo" | "favicon" };

/**
 * Logo picture URLs on a board page, best first: the page's own logo image, the
 * square logo in embedded JSON (Ashby), a logo-named og:image, then the page's
 * icon links as a last resort (the caller drops a picture shared by many companies,
 * which is the platform's default).
 */
export function boardLogoCandidates(html: string, pageUrl: string): BoardLogo[] {
  const root = parse(html);
  const out: BoardLogo[] = [];
  const add = (href: string | undefined, why: BoardLogo["why"]) => {
    if (!href) return;
    let url: string;
    try {
      url = new URL(href.replace(/&amp;/g, "&"), pageUrl).toString();
    } catch {
      return;
    }
    if (!/^https:/.test(url) || PLATFORM_MARK.test(url) || out.some((c) => c.url === url)) return;
    out.push({ url, why });
  };
  for (const img of root.querySelectorAll("img")) {
    const hint = `${img.getAttribute("class") ?? ""} ${img.getAttribute("alt") ?? ""} ${img.getAttribute("src") ?? ""}`;
    if (/logo/i.test(hint) && !PLATFORM_MARK.test(hint) && !/\blever logo\b|\bgreenhouse logo\b/i.test(hint)) add(img.getAttribute("src") ?? img.getAttribute("data-src"), "img-logo");
  }
  // Ashby keeps the company's logos in the page's embedded JSON; the square one first.
  for (const key of ["logoSquareImageUrl", "logoWordmarkImageUrl"]) {
    const m = new RegExp(`"${key}"\\s*:\\s*"(https:[^"]+)"`).exec(html);
    if (m) add(m[1].replace(/\\u002F/g, "/").replace(/\\\//g, "/"), "json-logo");
  }
  const og = root.querySelector('meta[property="og:image"]')?.getAttribute("content");
  if (og && /logo/i.test(og)) add(og, "og-logo");
  for (const link of root.querySelectorAll("link[rel]")) {
    if (/\bicon\b|apple-touch-icon/.test((link.getAttribute("rel") ?? "").toLowerCase())) add(link.getAttribute("href"), "favicon");
  }
  return out;
}
