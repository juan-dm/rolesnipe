/**
 * Second round of `npm run fetch-logos-more`: logos for companies that still have
 * no real logo after the first round (see docs/decisions.md, 21 Dec 2026).
 *
 *   boards  The logo shown on the company's own hosted job-board page
 *           (Greenhouse, Lever, Ashby, Personio, Recruitee, Teamtailor).
 *   retry   The 50 sites whose icons were unusable: .ico files of 32px or more,
 *           and sites that moved to a new domain (only those that passed
 *           stage 1 and its terms review in data/logo-approved.json).
 *
 * Rules kept: robots.txt of every host is read before the first request to it
 * (a 4xx answer means no rules); a disallowed path is never requested; one page
 * request per company and one request per picture; 1.5 s between requests; our
 * bot user agent. Pictures are self-hosted in public/logos/. Every file is
 * recorded in data/logo-manifest.json with where it came from. A picture that
 * shows up for two or more companies is the platform's default, and is dropped.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { parse as parseCsv } from "csv-parse/sync";
import sharp from "sharp";
import { USER_AGENT } from "../lib/crawler/fetch";
import { boardLogoCandidates, boardPageUrl } from "../lib/logos/boards";
import { biggestIcoImage } from "../lib/logos/ico";
import { cleanSvg, iconCandidates } from "../lib/logos/icons";
import { isMostlyWhite } from "../lib/logos/light";
import { robotsAllows } from "../lib/logos/robots";
import { slugify } from "../lib/public/jobs";

const OUT = "public/logos";
const MANIFEST = "data/logo-manifest.json";
const LOG = "private/logos/more-log.json";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Company = { name: string; slug: string; ats: string; ats_board_id: string };
type Entry = { source: string; sourceUrl: string; pageUrl: string; file: string; licence: string; fetchedAt: string };

const manifest: Record<string, Entry> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
const log: Record<string, string> = existsSync(LOG) ? JSON.parse(readFileSync(LOG, "utf8")) : {};
const robotsCache = new Map<string, string>();

async function get(url: string, accept: string) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: accept }, redirect: "follow", signal: AbortSignal.timeout(15000) });
    return { status: res.status, type: res.headers.get("content-type") ?? "", body: Buffer.from(await res.arrayBuffer()), finalUrl: res.url };
  } catch {
    return null;
  }
}

/** True if robots.txt of the URL's host lets our bot fetch it. Reads each host's robots.txt once. */
async function allowed(url: string): Promise<boolean> {
  const u = new URL(url);
  if (!robotsCache.has(u.host)) {
    await sleep(1500);
    const res = await get(`https://${u.host}/robots.txt`, "text/plain");
    // Only a real 200 text answer holds rules. A 4xx or an HTML page means "no rules" (RFC 9309); an unreachable or 5xx host means "stay away".
    if (!res || res.status >= 500) robotsCache.set(u.host, "User-agent: *\nDisallow: /");
    else robotsCache.set(u.host, res.status === 200 && !/html/i.test(res.type) ? res.body.toString("utf8") : "");
  }
  const text = robotsCache.get(u.host) ?? "";
  return !text || robotsAllows(text, USER_AGENT, u.pathname + u.search);
}

/** Save one downloaded picture as public/logos/<slug>.svg|png|fill.png. Returns the file name, or null if unusable. */
async function savePicture(slug: string, body: Buffer, type: string, url: string): Promise<string | null> {
  const isSvg = /svg/i.test(type) || url.split("?")[0].toLowerCase().endsWith(".svg");
  if (isSvg) {
    const svg = cleanSvg(body.toString("utf8"));
    if (!svg) return null;
    writeFileSync(`${OUT}/${slug}.svg`, svg);
    return `${slug}.svg`;
  }
  let input = body;
  if (/\.ico(\?|$)/i.test(url) || /icon/i.test(type)) {
    const ico = biggestIcoImage(body);
    if (!ico || ico.size < 32) return null;
    input = ico.kind === "png" ? ico.data : await sharp(ico.pixels, { raw: { width: ico.width, height: ico.height, channels: 4 } }).png().toBuffer();
  }
  const meta = await sharp(input, { failOn: "none" }).metadata();
  if (!meta.width || !meta.height || Math.min(meta.width, meta.height) < 32) return null;
  const stats = await sharp(input, { failOn: "none" }).ensureAlpha().stats();
  const opaque = !meta.hasAlpha || stats.channels[3].min > 250;
  const squarish = Math.max(meta.width, meta.height) / Math.min(meta.width, meta.height) <= 1.25;
  const fill = opaque && squarish;
  let pipeline = sharp(input, { failOn: "none" });
  if (!fill) pipeline = sharp(await pipeline.trim().toBuffer().catch(() => input), { failOn: "none" });
  let png = await pipeline.resize(128, 128, { fit: fill ? "cover" : "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ compressionLevel: 9 }).toBuffer();
  // A white logo on transparency would vanish on the white tile: put it on a dark one (and fill the tile).
  const dark = !fill && isMostlyWhite(await sharp(png).ensureAlpha().raw().toBuffer());
  if (dark) png = await sharp(png).flatten({ background: "#16191a" }).png({ compressionLevel: 9 }).toBuffer();
  const file = `${slug}${fill || dark ? ".fill" : ""}.png`;
  writeFileSync(`${OUT}/${file}`, png);
  return file;
}

const missing = (): Company[] => {
  const rows = parseCsv(readFileSync("data/companies.csv"), { columns: true }) as Company[];
  const have = new Set(readdirSync(OUT).map((f) => f.split(".")[0]));
  // missing.txt (written by `npm run logo-sheet`) lists the slugs that still show a letter tile.
  const tiles = new Set(readFileSync("private/logos/missing.txt", "utf8").split("\n").map((l) => l.split("\t")[0]).filter(Boolean));
  return rows.filter((r) => tiles.has(r.slug) && !have.has(r.slug));
};

async function boards(only?: string[]) {
  mkdirSync(OUT, { recursive: true });
  const hashes = new Map<string, string[]>(); // picture hash → slugs that got it
  const found: { slug: string; file: string; url: string; page: string; hash: string }[] = [];
  for (const c of missing()) {
    if (only && !only.includes(c.slug)) continue;
    const page = boardPageUrl(c.ats, c.ats_board_id);
    if (!page) continue;
    if (!(await allowed(page))) {
      log[c.slug] = "board page: robots.txt disallows";
      continue;
    }
    // The page is saved to private/logos/html/ so a rerun or a tweak to the picker never asks the site twice.
    const cachePath = `private/logos/html/${c.slug}.html`;
    mkdirSync("private/logos/html", { recursive: true });
    let res: { status: number; type: string; body: Buffer; finalUrl: string } | null;
    if (existsSync(cachePath)) res = { status: 200, type: "text/html", body: readFileSync(cachePath), finalUrl: page };
    else {
      await sleep(1500);
      res = await get(page, "text/html");
      if (res && res.status === 200) writeFileSync(cachePath, res.body);
    }
    if (!res || res.status !== 200) {
      log[c.slug] = `board page: ${res ? "HTTP " + res.status : "no answer"}`;
      console.log(`  ✗ ${c.slug}: ${log[c.slug]}`);
      continue;
    }
    const logos = boardLogoCandidates(res.body.toString("utf8"), res.finalUrl).slice(0, 3);
    let done = false;
    for (const cand of logos) {
      if (!(await allowed(cand.url))) continue;
      await sleep(1500);
      const img = await get(cand.url, "image/*");
      if (!img || img.status !== 200 || img.body.length < 200 || img.body.length > 2_000_000) continue;
      const hash = createHash("sha256").update(img.body).digest("hex").slice(0, 16);
      const file = await savePicture(c.slug, img.body, img.type, cand.url).catch(() => null);
      if (!file) continue;
      found.push({ slug: c.slug, file, url: cand.url, page: res.finalUrl, hash });
      hashes.set(hash, [...(hashes.get(hash) ?? []), c.slug]);
      console.log(`  ✓ ${c.slug}: ${cand.why} ${cand.url}`);
      done = true;
      break;
    }
    if (!done) {
      log[c.slug] = logos.length ? "board page: logo picture unusable or blocked" : "board page: no logo found on the page";
      console.log(`  ✗ ${c.slug}: ${log[c.slug]}`);
    }
  }
  // The same picture on two or more companies is the platform's default: drop it.
  for (const f of found) {
    if ((hashes.get(f.hash) ?? []).length > 1) {
      const path = `${OUT}/${f.file}`;
      if (existsSync(path)) unlinkSync(path);
      log[f.slug] = "board page: only the platform's default picture";
      continue;
    }
    manifest[f.slug] = { source: "job-board page", sourceUrl: f.url, pageUrl: f.page, file: f.file, licence: "Company logo (trademark of its owner); shown only to identify the company", fetchedAt: new Date().toISOString().slice(0, 10) };
  }
  save();
}

const registrable = (host: string) => host.split(".").slice(-2).join(".");
type Target = { slug: string; host: string };

/**
 * Companies whose first-round icon was unusable (and sites that moved domain).
 * Home page asked once more (the first round did not keep it), icons on the
 * same site tried including .ico; icons on another domain are listed in the log, not fetched.
 */
async function retry(targets: Target[], crossOk: Set<string>) {
  const cross: Record<string, string[]> = existsSync("private/logos/cross-domain.json") ? JSON.parse(readFileSync("private/logos/cross-domain.json", "utf8")) : {};
  for (const t of targets) {
    if (readdirSync(OUT).some((f) => f.split(".")[0] === t.slug)) continue;
    const home = `https://${t.host}/`;
    if (!(await allowed(home))) {
      log[t.slug] = "home page: robots.txt disallows";
      continue;
    }
    const cachePath = `private/logos/html/home-${t.slug}.html`;
    mkdirSync("private/logos/html", { recursive: true });
    let res: { status: number; type: string; body: Buffer; finalUrl: string } | null;
    if (existsSync(cachePath)) res = { status: 200, type: "text/html", body: readFileSync(cachePath), finalUrl: home };
    else {
      await sleep(1500);
      res = await get(home, "text/html");
      if (res && res.status === 200) writeFileSync(cachePath, res.body);
    }
    if (!res || res.status !== 200) {
      log[t.slug] = `home page: ${res ? "HTTP " + res.status : "no answer"}`;
      console.log(`  ✗ ${t.slug}: ${log[t.slug]}`);
      continue;
    }
    const finalHost = new URL(res.finalUrl).hostname;
    if (registrable(finalHost) !== registrable(t.host)) {
      log[t.slug] = `home page redirects to another site (${finalHost})`;
      continue;
    }
    const all = iconCandidates(res.body.toString("utf8"), res.finalUrl);
    const same = all.filter((c) => registrable(new URL(c.url).hostname) === registrable(t.host));
    const other = all.filter((c) => registrable(new URL(c.url).hostname) !== registrable(t.host));
    const fallback = [`https://${finalHost}/apple-touch-icon.png`, `https://${finalHost}/favicon.ico`].map((url) => ({ url, kind: "png" as const, size: 0 }));
    const tryList = [...same, ...other.filter((c) => crossOk.has(registrable(new URL(c.url).hostname))), ...fallback];
    let saved = "";
    for (const c of tryList.slice(0, 7)) {
      if (!(await allowed(c.url))) continue;
      await sleep(1500);
      const img = await get(c.url, "image/*");
      if (!img || img.status !== 200 || img.body.length < 100 || img.body.length > 1_000_000 || /html/i.test(img.type)) continue;
      const file = await savePicture(t.slug, img.body, img.type, c.url).catch(() => null);
      if (!file) continue;
      manifest[t.slug] = { source: "company website icon", sourceUrl: c.url, pageUrl: res.finalUrl, file, licence: "Company logo (trademark of its owner); shown only to identify the company", fetchedAt: new Date().toISOString().slice(0, 10) };
      saved = c.url;
      break;
    }
    if (saved) console.log(`  ✓ ${t.slug}: ${saved}`);
    else {
      const hosts = [...new Set(other.map((c) => registrable(new URL(c.url).hostname)))];
      if (hosts.length) cross[t.slug] = hosts;
      log[t.slug] = hosts.length ? `icon only on another domain (${hosts.join(", ")})` : "no usable icon (none found, smaller than 32px, or blocked by robots.txt)";
      console.log(`  ✗ ${t.slug}: ${log[t.slug]}`);
    }
  }
  writeFileSync("private/logos/cross-domain.json", JSON.stringify(cross, null, 2));
  save();
}

function save() {
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  writeFileSync(LOG, JSON.stringify(log, null, 2));
  const files = readdirSync(OUT).filter((f) => /\.(svg|png)$/.test(f));
  const bySlug = new Map(files.map((f) => [f.split(".")[0], f]));
  const rows = parseCsv(readFileSync("data/companies.csv"), { columns: true }) as { name: string; slug: string }[];
  for (const row of rows) {
    const file = bySlug.get(row.slug);
    if (file && !bySlug.has(slugify(row.name))) bySlug.set(slugify(row.name), file);
  }
  const lines = [...bySlug.entries()].sort().map(([slug, f]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(f)},`);
  writeFileSync(
    "lib/public/logo-files.ts",
    `// GENERATED by scripts/fetch-logos-fetch.ts and scripts/fetch-logos-more.ts. Do not edit by hand.
// Logos saved into public/logos/ (served from our own domain). Where each came from: data/logo-manifest.json.
// Brand marks belong to their owners; they are shown only to identify the company.
export const LOGO_FILES: Record<string, string> = {
${lines.join("\n")}
};
`,
  );
  console.log(`logo-files.ts: ${files.length} files`);
}

/** One-off: re-save logos already in public/logos/ that are white on transparent, on a dark tile. */
async function darkenWhiteLogos() {
  for (const f of readdirSync(OUT).filter((n) => n.endsWith(".png") && !n.endsWith(".fill.png"))) {
    const raw = await sharp(`${OUT}/${f}`).ensureAlpha().raw().toBuffer();
    if (!isMostlyWhite(raw)) continue;
    const slug = f.split(".")[0];
    const png = await sharp(`${OUT}/${f}`).flatten({ background: "#16191a" }).png({ compressionLevel: 9 }).toBuffer();
    writeFileSync(`${OUT}/${slug}.fill.png`, png);
    unlinkSync(`${OUT}/${f}`);
    if (manifest[slug]) manifest[slug].file = `${slug}.fill.png`;
    console.log(`  dark tile: ${slug}`);
  }
  save();
}

const [cmd, ...args] = process.argv.slice(2);
async function main() {
  if (cmd === "boards") await boards(args.length ? args : undefined);
  else if (cmd === "darken") await darkenWhiteLogos();
  else if (cmd === "retry") {
    // Unusable first-round icons, plus moved sites that passed the robots/terms check (report-moved.json) or were approved by reading their terms.
    const failed = JSON.parse(readFileSync("private/logos/fetch-failed.json", "utf8")) as { slug: string; host: string; reason: string }[];
    const moved = JSON.parse(readFileSync("private/logos/report-moved.json", "utf8")) as { slug: string; host: string; verdict: string }[];
    const approved = existsSync("data/logo-approved-moved.json") ? (JSON.parse(readFileSync("data/logo-approved-moved.json", "utf8")) as { slugs: string[] }).slugs : [];
    const movedOk = moved.filter((m) => m.verdict === "pass" || approved.includes(m.slug)).map((m) => ({ slug: m.slug, host: m.host }));
    const same = failed.filter((f) => /no usable icon/.test(f.reason)).map((f) => ({ slug: f.slug, host: f.host }));
    const crossOk = new Set<string>(existsSync("data/logo-approved-cdn.json") ? (JSON.parse(readFileSync("data/logo-approved-cdn.json", "utf8")) as { domains: string[] }).domains : []);
    await retry([...movedOk, ...same].filter((t) => !args.length || args.includes(t.slug)), crossOk);
  } else console.log("usage: npm run fetch-logos-more -- boards [slug...] | retry [slug...]");
}
main();
