/**
 * Stage 2 of `npm run fetch-logos`: for every site that passed stage 1 (or that a
 * person approved in data/logo-approved.json after reading its terms), ask the
 * home page once, pick the best icon, download it once, normalise it and save
 * it to public/logos/. Then rewrite lib/public/logo-files.ts (slug → file).
 * A file named <slug>.fill.png is an opaque icon that fills the whole tile; any other file is padded. Skips a company that already has a file, so a rerun only fills gaps.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { parse as parseCsv } from "csv-parse/sync";
import sharp from "sharp";
import { slugify } from "../lib/public/jobs";
import { USER_AGENT } from "../lib/crawler/fetch";
import { cleanSvg, iconCandidates } from "../lib/logos/icons";
import { robotsAllows } from "../lib/logos/robots";

type Report = { slug: string; host: string; verdict: "pass" | "flagged" };
const OUT = "public/logos";
const FAILED = "private/logos/fetch-failed.json";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string, accept: string) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: accept }, redirect: "follow", signal: AbortSignal.timeout(15000) });
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, type: res.headers.get("content-type") ?? "", body: buf, finalUrl: res.url };
  } catch {
    return null;
  }
}

const registrable = (host: string) => host.split(".").slice(-2).join(".");

/** Square PNG of at most 128px. Opaque icons (their own background) fill the tile; transparent ones are padded. */
export async function normaliseRaster(input: Buffer): Promise<{ png: Buffer; fill: boolean } | null> {
  const image = sharp(input, { failOn: "none" });
  const meta = await image.metadata();
  if (!meta.width || !meta.height || Math.min(meta.width, meta.height) < 48) return null;
  const stats = await sharp(input, { failOn: "none" }).ensureAlpha().stats();
  const alpha = stats.channels[3];
  const fill = !meta.hasAlpha || alpha.min > 250;
  const png = await sharp(input, { failOn: "none" })
    .resize(128, 128, { fit: fill ? "cover" : "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
  return { png, fill };
}

export async function fetchStage(reportPath: string, approved: string[]) {
  const reports = JSON.parse(readFileSync(reportPath, "utf8")) as Report[];
  const todo = reports.filter((r) => r.verdict === "pass" || approved.includes(r.slug));
  mkdirSync(OUT, { recursive: true });
  const failed: { slug: string; host: string; reason: string }[] = existsSync(FAILED) ? JSON.parse(readFileSync(FAILED, "utf8")) : [];
  console.log(`${todo.length} sites cleared (${reports.filter((r) => r.verdict === "pass").length} passed the check, ${approved.length} approved by reading their terms).`);
  for (const r of todo) {
    if (readdirSync(OUT).some((f) => f.split(".")[0] === r.slug)) continue;
    const fail = (reason: string) => {
      console.log(`  ✗ ${r.slug}: ${reason}`);
      failed.push({ slug: r.slug, host: r.host, reason });
    };
    const robots = await get(`https://${r.host}/robots.txt`, "text/plain");
    const robotsText = robots && robots.status === 200 && !/html/i.test(robots.type) ? robots.body.toString("utf8") : "";
    await sleep(500);
    const page = await get(`https://${r.host}/`, "text/html");
    if (!page || page.status !== 200) {
      fail(`home page ${page ? "HTTP " + page.status : "request failed"}`);
      continue;
    }
    const pageHost = new URL(page.finalUrl).hostname;
    if (registrable(pageHost) !== registrable(r.host)) {
      fail(`home page redirects to another site (${pageHost})`);
      continue;
    }
    const html = page.body.toString("utf8");
    const candidates = iconCandidates(html, page.finalUrl).filter((c) => registrable(new URL(c.url).hostname) === registrable(r.host));
    // Fallback paths if the page names nothing usable.
    const extra = ["/apple-touch-icon.png"].map((p) => ({ url: `https://${pageHost}${p}`, kind: "apple" as const, size: 0 }));
    let saved = "";
    for (const c of [...candidates, ...extra].slice(0, 5)) {
      const path = new URL(c.url).pathname;
      if (robotsText && !robotsAllows(robotsText, USER_AGENT, path)) continue;
      if (c.kind === "ico") continue; // sharp can't read .ico and they are tiny
      await sleep(500);
      const res = await get(c.url, "image/*");
      if (!res || res.status !== 200 || res.body.length > 1_000_000 || res.body.length < 100) continue;
      if (c.kind === "svg") {
        const svg = cleanSvg(res.body.toString("utf8"));
        if (!svg) continue;
        writeFileSync(`${OUT}/${r.slug}.svg`, svg);
        saved = `svg ${c.url}`;
        break;
      }
      if (!/image/i.test(res.type)) continue;
      const norm = await normaliseRaster(res.body).catch(() => null);
      if (!norm) continue;
      writeFileSync(`${OUT}/${r.slug}${norm.fill ? ".fill" : ""}.png`, norm.png);
      saved = `${norm.fill ? "png-fill" : "png-pad"} ${c.url}`;
      break;
    }
    if (saved) console.log(`  ✓ ${r.slug}: ${saved}`);
    else fail("no usable icon (none found, too small, or robots.txt blocks them)");
    await sleep(500);
  }
  writeFileSync(FAILED, JSON.stringify(failed, null, 2));
  writeManifest();
}

/** lib/public/logo-files.ts: which slugs have a saved file. */
function writeManifest() {
  const files = existsSync(OUT) ? readdirSync(OUT).filter((f) => /\.(svg|png)$/.test(f)) : [];
  const bySlug = new Map(files.map((f) => [f.split(".")[0], f]));
  // /saved only has the company's name, so it looks the logo up by slugify(name) too.
  const rows = parseCsv(readFileSync("data/companies.csv"), { columns: true }) as { name: string; slug: string }[];
  for (const row of rows) {
    const file = bySlug.get(row.slug);
    if (file && !bySlug.has(slugify(row.name))) bySlug.set(slugify(row.name), file);
  }
  const lines = [...bySlug.entries()].sort().map(([slug, f]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(f)},`);
  writeFileSync(
    "lib/public/logo-files.ts",
    `// GENERATED by scripts/fetch-logos-fetch.ts (npm run fetch-logos -- fetch). Do not edit by hand.
// Logos saved from each company's own website into public/logos/ (served from our own domain).
// Brand marks belong to their owners; they are shown only to identify the company.
export const LOGO_FILES: Record<string, string> = {
${lines.join("\n")}
};
`,
  );
  console.log(`logo-files.ts: ${files.length} files`);
}
