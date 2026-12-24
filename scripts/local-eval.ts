/**
 * Runs the local rules (lib/extract/local.ts) on the frozen eval listings and
 * writes their answers in the same format as a model's, so the same scorer
 * compares them:
 *
 *   npm run local-eval
 *   python3 evals/score.py --prompt local-v2 --split dev     (or dev2, test)
 *
 * Reads the frozen copy in evals/data/listings.jsonl (`npm run eval -- export`
 * makes it), so it needs no database key. No AI, no database. The answers file is
 * gitignored like the others, and no listing text goes in it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { localFields, type Source } from "../lib/extract/local";
import { LOCAL_READER } from "../lib/extract/process-local";

/** The fields the rules read, from a listing as the model sees it: "Name: value" lines, then the description. */
function parseListing(text: string): Source {
  const [head, ...body] = text.split("\n\nDescription:\n");
  const line = (name: string) => head.split("\n").find((l) => l.startsWith(`${name}: `))?.slice(name.length + 2) ?? null;
  return { title: line("Title") ?? "", location: line("Location"), employment_type: line("Employment type"), description: body.join("\n\nDescription:\n") };
}

const listings = readFileSync("evals/data/listings.jsonl", "utf8").trim().split("\n")
  .map((line) => JSON.parse(line) as { job_id: number; text: string })
  .sort((a, b) => a.job_id - b.job_id);
const lines = listings.map((listing) => {
  const { level, role_family, cities, languages_required, visa_sponsorship } = localFields(parseListing(listing.text));
  // The rules never read the stack or graduation years, so those stay empty.
  return JSON.stringify({
    job_id: listing.job_id, ...LOCAL_READER, error: null, level, role_family, cities, languages_required,
    stack: [], grad_year_min: null, grad_year_max: null, visa_sponsorship,
  });
});
const file = `evals/data/answers-${LOCAL_READER.prompt_version}.jsonl`;
writeFileSync(file, lines.join("\n") + "\n");
console.log(`${lines.length} answers written to ${file}`);
