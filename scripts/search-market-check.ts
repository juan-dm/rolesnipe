// Run with node --import tsx scripts/search-market-check.ts.
// Structured labels only. This measures field matching, not human relevance.
import { readFileSync } from "node:fs";
import type { PublicJob } from "../lib/public/jobs";
import { runSearch } from "../lib/public/search";

const jobs: PublicJob[] = JSON.parse(readFileSync("evals/search/jobs.json", "utf8"));
const markets = [
  ["London", "internship", "English", "en"],
  ["Barcelona", "prácticas", "inglés", "en"],
  ["München", "Praktikum", "Deutsch", "de", "Munich"],
  ["Paris", "stage", "français", "fr"],
  ["Amsterdam", "stage", "Nederlands", "nl"],
];
const scores: number[] = [];
for (const [city, level, language, code, canonical = city] of markets) {
  for (const [role, family] of [["", ""], ["software engineering", "swe"], ["data", "data"], ["marketing", "growth_gtm"]]) {
    const q = [role, level, city, language].filter(Boolean).join(" ");
    const relevant = new Set(jobs.filter(j =>
      j.level === "intern" && j.cities.includes(canonical) && j.languages_required.includes(code)
      && (!family || j.role_family === family) && (!j.deadline || j.deadline >= "2026-12-21")
    ).map(j => j.id));
    const top = runSearch(jobs, { q }, "2026-12-21").jobs.slice(0, 10);
    const hits = top.filter(j => relevant.has(j.id)).length;
    console.log(q, hits, "of", relevant.size);
    if (relevant.size) scores.push(hits / Math.min(10, relevant.size));
  }
}
console.log("Answerable queries", scores.length, "mean recall@10", scores.reduce((a,b) => a+b, 0) / scores.length);
