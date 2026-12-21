/**
 * Dev script: gets each company's real logo from its own website and saves it in
 * the repo (public/logos/), so visitors never load anything from a third party.
 *
 * Run: npm run fetch-logos -- check     (stage 1: robots.txt + terms of use, per site)
 *      npm run fetch-logos -- fetch     (stage 2: logos, only from sites that passed)
 *
 * Hard rule (CLAUDE.md): before the first request to a new site we read its
 * robots.txt and terms of use, and those two are the only requests until then.
 * Stage 1 does exactly that and writes private/logos/report.json:
 *   - robots.txt must allow our bot on "/" and on the logo paths we would ask for;
 *   - a terms page must be found (a few standard addresses are tried; those are
 *     "reading the terms") and its text must not mention scraping, crawling, bots,
 *     automated access and the like. Anything else is "flagged": no logo request
 *     is made to a flagged site unless a person read the terms and listed the
 *     slug in data/logo-approved.json.
 * Stage 2 asks each passed site's home page once, picks its best icon (SVG, then
 * apple-touch-icon, then the biggest icon), downloads it once, normalises it
 * (see lib/logos/normalise.ts) and writes public/logos/<slug>.<svg|png>.
 */
import { parse as parseCsv } from "csv-parse/sync";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parse as parseHtml } from "node-html-parser";
import { USER_AGENT } from "../lib/crawler/fetch";
import { robotsAllows } from "../lib/logos/robots";

type Company = { name: string; slug: string; website: string };
type Report = {
  slug: string;
  host: string;
  robots: "allows" | "blocks" | "none" | "error";
  termsUrl: string | null;
  termsFlags: string[]; // short excerpts around words that might forbid automated access
  termsChars: number;
  verdict: "pass" | "flagged";
  reason: string;
};

const REPORT = "private/logos/report.json";
// Sites whose `website` column is a careers site, not the company's own site.
const HOST_OVERRIDE: Record<string, string> = {
  amazon: "www.amazon.com",
  microsoft: "www.microsoft.com",
  bloomberg: "www.bloomberg.com",
  asml: "www.asml.com",
  openai: "openai.com",
  fin: "fin.ai",
  "booking-com": "www.booking.com",
};
const TERMS_PATHS = [
  "/terms", "/terms-of-use", "/terms-and-conditions", "/terms-of-service", "/legal/terms", "/legal", "/legal-notice",
  "/agb", "/nutzungsbedingungen", "/cgu", "/conditions-generales", "/aviso-legal", "/condiciones",
];
// Words in a terms page that might forbid what we do. A hit does not mean "forbidden": it means a person reads it.
const FORBID = /scrap|crawl|spider|\brobots?\b|\bbots?\b|automat|data[- ]mining|harvest|extract(?:ing)? (?:data|content)|machine[- ]readable|web[- ]?harvest|screen[- ]?scrap/i;

function hostOf(company: Company): string {
  if (HOST_OVERRIDE[company.slug]) return HOST_OVERRIDE[company.slug];
  const host = new URL(company.website).hostname;
  return host.replace(/^careers\./, "");
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string, accept = "text/html,*/*"): Promise<{ status: number; type: string; body: Buffer; finalUrl: string } | null> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: accept }, redirect: "follow", signal: AbortSignal.timeout(15000) });
    return { status: res.status, type: res.headers.get("content-type") ?? "", body: Buffer.from(await res.arrayBuffer()), finalUrl: res.url };
  } catch {
    return null;
  }
}

function plainText(html: string): string {
  const root = parseHtml(html, { blockTextElements: { script: false, style: false, noscript: false } });
  root.querySelectorAll("script, style, noscript, svg").forEach((n) => n.remove());
  return root.textContent.replace(/\s+/g, " ").trim();
}

async function checkHost(company: Company): Promise<Report> {
  const host = hostOf(company);
  const base: Report = { slug: company.slug, host, robots: "error", termsUrl: null, termsFlags: [], termsChars: 0, verdict: "flagged", reason: "" };
  // 1. robots.txt
  const robots = await get(`https://${host}/robots.txt`, "text/plain");
  let robotsText = "";
  if (!robots) return { ...base, reason: "robots.txt: request failed" };
  if (robots.status === 404 || robots.status === 410) base.robots = "none";
  else if (robots.status === 200 && !/html/i.test(robots.type)) {
    robotsText = robots.body.toString("utf8");
    base.robots = robotsAllows(robotsText, USER_AGENT, "/") ? "allows" : "blocks";
  } else if (robots.status === 200) base.robots = "none"; // a web page instead of a rules file: no rules
  else return { ...base, reason: `robots.txt: HTTP ${robots.status}` };
  if (base.robots === "blocks") return { ...base, reason: "robots.txt blocks our bot on /" };
  // The icon paths stage 2 may ask for must be allowed too.
  for (const path of ["/apple-touch-icon.png", "/favicon.ico", "/favicon.svg"]) {
    if (robotsText && !robotsAllows(robotsText, USER_AGENT, path)) return { ...base, reason: `robots.txt blocks ${path}` };
  }
  // 2. terms of use
  for (const path of TERMS_PATHS) {
    if (robotsText && !robotsAllows(robotsText, USER_AGENT, path)) continue;
    await sleep(400);
    const page = await get(`https://${host}${path}`);
    if (!page || page.status !== 200 || !/html/i.test(page.type)) continue;
    const text = plainText(page.body.toString("utf8"));
    const title = parseHtml(page.body.toString("utf8")).querySelector("title")?.textContent ?? "";
    if (text.length < 1500 || !/terms|conditions|agb|nutzungs|cgu|conditions g|aviso legal|legal/i.test(title + " " + text.slice(0, 400))) continue;
    base.termsUrl = page.finalUrl;
    base.termsChars = text.length;
    for (const m of text.matchAll(new RegExp(FORBID.source, "gi"))) {
      base.termsFlags.push(text.slice(Math.max(0, m.index - 90), m.index + 130));
      if (base.termsFlags.length >= 4) break;
    }
    break;
  }
  if (!base.termsUrl) return { ...base, reason: "no readable terms page at the standard addresses" };
  if (base.termsFlags.length > 0) return { ...base, reason: "terms mention bots/scraping/automation: a person must read them" };
  return { ...base, verdict: "pass", reason: "robots allows, terms read, no automation wording" };
}

async function pool<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

function companiesWithoutIcon(): Company[] {
  const rows = parseCsv(readFileSync("data/companies.csv"), { columns: true }) as Company[];
  const have = new Set([...readFileSync("lib/public/logo-paths.ts", "utf8").matchAll(/^ {2}"([^"]+)": \{/gm)].map((m) => m[1]));
  return rows.filter((row) => !have.has(row.slug));
}

async function main() {
  const stage = process.argv[2];
  mkdirSync("private/logos", { recursive: true });
  if (stage === "check") {
    const companies = companiesWithoutIcon();
    console.log(`${companies.length} companies without a simple-icons logo. Reading robots.txt and terms (one site at a time per host).`);
    // Hosts are different sites, so 6 at once is still one request at a time per site.
    const reports = await pool(companies, 6, checkHost);
    writeFileSync(REPORT, JSON.stringify(reports, null, 2));
    const passed = reports.filter((r) => r.verdict === "pass").length;
    console.log(`pass ${passed}, flagged ${reports.length - passed}. Written to ${REPORT}`);
    const why = new Map<string, number>();
    for (const r of reports) why.set(r.reason, (why.get(r.reason) ?? 0) + 1);
    for (const [reason, n] of [...why.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${n}  ${reason}`);
    return;
  }
  if (stage === "check-hosts") {
    // `check-hosts slug=new.host ...`: robots.txt + terms check for sites that moved to a new domain (stage 1 only read the old one).
    const wanted = new Map(process.argv.slice(3).map((a) => a.split("=") as [string, string]));
    for (const [slug, host] of wanted) HOST_OVERRIDE[slug] = host;
    const companies = (parseCsv(readFileSync("data/companies.csv"), { columns: true }) as Company[]).filter((row) => wanted.has(row.slug));
    const reports = await pool(companies, 3, checkHost);
    writeFileSync("private/logos/report-moved.json", JSON.stringify(reports, null, 2));
    for (const r of reports) console.log(`  ${r.verdict === "pass" ? "pass   " : "flagged"} ${r.slug} (${r.host}): ${r.reason}`);
    return;
  }
  if (stage === "fetch") {
    const { fetchStage } = await import("./fetch-logos-fetch");
    await fetchStage(REPORT, existsSync("data/logo-approved.json") ? (JSON.parse(readFileSync("data/logo-approved.json", "utf8")) as { slugs: string[] }).slugs : []);
    return;
  }
  console.log("Usage: npm run fetch-logos -- check | fetch");
}

void main();
