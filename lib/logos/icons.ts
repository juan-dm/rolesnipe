/**
 * Picks a company's best logo from its home page's <head>, and cleans SVGs.
 * Plain functions (no network): tested in tests/logos/icons.test.ts.
 */
import { parse } from "node-html-parser";

export type IconCandidate = { url: string; kind: "svg" | "apple" | "png" | "ico"; size: number };

const KIND_RANK = { svg: 0, apple: 1, png: 2, ico: 3 } as const;

/** Icon links in a page, best first: SVG, then apple-touch-icon, then the biggest PNG, then .ico. */
export function iconCandidates(html: string, pageUrl: string): IconCandidate[] {
  const root = parse(html);
  const out: IconCandidate[] = [];
  for (const link of root.querySelectorAll("link[rel]")) {
    const rel = (link.getAttribute("rel") ?? "").toLowerCase();
    const href = link.getAttribute("href");
    if (!href || !/\bicon\b|apple-touch-icon/.test(rel)) continue;
    let url: string;
    try {
      url = new URL(href, pageUrl).toString();
    } catch {
      continue;
    }
    if (!/^https:/.test(url)) continue;
    const type = (link.getAttribute("type") ?? "").toLowerCase();
    const path = new URL(url).pathname.toLowerCase();
    const sizeMatch = /(\d+)x\d+/.exec(link.getAttribute("sizes") ?? "");
    const size = sizeMatch ? Number(sizeMatch[1]) : 0;
    const kind: IconCandidate["kind"] =
      type.includes("svg") || path.endsWith(".svg") ? "svg" : rel.includes("apple-touch-icon") ? "apple" : type.includes("icon") || path.endsWith(".ico") ? "ico" : "png";
    if (!out.some((c) => c.url === url)) out.push({ url, kind, size });
  }
  return out.sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind] || b.size - a.size);
}

/**
 * Makes a downloaded SVG safe to serve from our own domain: no scripts, no
 * event handlers, no foreignObject, no external references. Null if it is not an
 * SVG, is huge, or relies on something we removed (an <image> pointing elsewhere).
 */
export function cleanSvg(svg: string): string | null {
  if (svg.length > 200_000 || !/<svg[\s>]/i.test(svg)) return null;
  if (/<image[\s>]/i.test(svg)) return null; // embedded or linked bitmaps: not a vector logo
  let out = svg
    .replace(/<\?xml[^>]*\?>/gi, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/(xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, "");
  if (/<script|javascript:|url\(\s*["']?https?:/i.test(out)) return null;
  if (!/viewBox\s*=/i.test(out)) {
    const w = /<svg[^>]*\swidth\s*=\s*["']?([\d.]+)/i.exec(out)?.[1];
    const h = /<svg[^>]*\sheight\s*=\s*["']?([\d.]+)/i.exec(out)?.[1];
    if (!w || !h) return null;
    out = out.replace(/<svg/i, `<svg viewBox="0 0 ${w} ${h}"`);
  }
  return out.trim();
}
