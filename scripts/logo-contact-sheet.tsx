/**
 * Dev script: npm run logo-sheet. Draws every company's tile with the real
 * <CompanyLogo> component into private/logos/contact-sheet.html, labelled with
 * where the logo came from (simple-icons / own site / monogram), so all of them
 * can be checked at a glance. Open the file in a browser.
 */
import { parse as parseCsv } from "csv-parse/sync";
import { readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { CompanyLogo } from "../app/_components/CompanyLogo";
import { LOGO_FILES } from "../lib/public/logo-files";
import { LOGO_PATHS } from "../lib/public/logo-paths";

const rows = parseCsv(readFileSync("data/companies.csv"), { columns: true }) as { name: string; slug: string }[];
const source = (slug: string) => (LOGO_PATHS[slug] ? "icons" : LOGO_FILES[slug] ? "site" : "none");
const counts = { icons: 0, site: 0, none: 0 };
const cells = rows
  .map((row) => {
    const kind = source(row.slug);
    counts[kind]++;
    const tile = renderToStaticMarkup(<CompanyLogo name={row.name} slug={row.slug} size={64} />).replaceAll('src="/logos/', 'src="../../public/logos/');
    return `<figure class="${kind}">${tile}<figcaption>${row.name.replace(/&/g, "&amp;")}<small>${kind}</small></figcaption></figure>`;
  })
  .join("\n");
const css = `
:root{--rule:#cdd8d4;--surface:#fbfcfb}
body{font:13px system-ui;background:#eef2ef;margin:24px;color:#0e2a2e}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:14px}
figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}
figure.none{outline:2px dashed #c0392b;outline-offset:4px;border-radius:10px}
figcaption{display:flex;flex-direction:column}small{opacity:.6}
.inline-flex{display:inline-flex}.shrink-0{flex-shrink:0}.items-center{align-items:center}.justify-center{justify-content:center}
.border{border:1px solid var(--rule)}.bg-surface{background:var(--surface)}.bg-white{background:#fff}.overflow-hidden{overflow:hidden}
.h-full{height:100%}.w-full{width:100%}.object-cover{object-fit:cover}.object-contain{object-fit:contain}.serif{font-family:Georgia,serif;font-style:italic}`;
writeFileSync(
  "private/logos/contact-sheet.html",
  `<!doctype html><meta charset="utf-8"><title>Logo contact sheet</title><style>${css}</style><h2>${rows.length} companies: ${counts.icons} simple-icons, ${counts.site} own website, ${counts.none} missing (red dashes)</h2><div class="grid">${cells}</div>`,
);
console.log(counts);
