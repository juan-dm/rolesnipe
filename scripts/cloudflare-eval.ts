/**
 * Scores Llama 3.3 70B on Cloudflare Workers AI against our labels (roadmap, A2 to A4).
 *
 *   npm run cloudflare-eval -- --split dev --dry-run     what it would read; no requests
 *   npm run cloudflare-eval -- --split dev [--limit N]   read the listings that have no answer yet
 *   npm run cloudflare-eval -- --split dev --check-only  check the saved answers again; no requests
 *   python3 evals/score.py --prompt llama-3.3-70b-v3-checked --split dev
 *   python3 evals/verdict.py --split dev2                does it pass the rule?
 *
 * Needs evals/data/listings.jsonl (`npm run eval -- export`) and the two
 * CLOUDFLARE_ names in .env.local. It never opens the database: answers go only
 * to evals/data/answers-llama-3.3-70b-<prompt>.jsonl, which Git ignores. The
 * same answers after lib/extract/evidence.ts go to "…-checked.jsonl" beside it:
 * that is the version that counts.
 *
 * The test set is read once, with the frozen version (A4): `--split test` reads
 * half a day, only on a day whose allowance is untouched, and shows no answers.
 * evals/score.py and evals/verdict.py refuse it until all 124 are read.
 */
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { parseArgs } from "node:util";
import { neuronsToday, readOffline, testListingsForNow, unanswered, type FrozenListing, type OfflineAnswer } from "../lib/eval/offline";
import { keepSupported } from "../lib/extract/evidence";
import { createCloudflareLlm, FREE_NEURONS_PER_DAY } from "../lib/extract/llm-cloudflare";
import { frozenProblem, loadPrompt } from "../lib/extract/prompts";
import { Limiter } from "../lib/extract/rate-limit";

const DATA = "evals/data";
const LISTINGS = `${DATA}/listings.jsonl`;
/** Every answers file this script writes starts like this, so the day's use adds up across prompt versions. */
const ANSWERS_PREFIX = "answers-llama-3.3-70b-";
/** Copies of answers already counted, so the day's use skips them. */
const CHECKED_SUFFIX = "-checked.jsonl";
/** Our own stop, under the free allowance. */
const NEURON_CAP = FREE_NEURONS_PER_DAY - 300;
/** Cloudflare allows 300 a minute. Five at a time, at about 5 s each, is about 60. */
const REQUESTS_PER_MINUTE = 240;
const AT_ONCE = 5;

function readLines<T>(file: string): T[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as T);
}

async function main() {
  const { values } = parseArgs({
    options: { split: { type: "string" }, prompt: { type: "string", default: "v3" }, limit: { type: "string" }, "dry-run": { type: "boolean" }, "check-only": { type: "boolean" } },
  });
  if (values.split !== "dev" && values.split !== "dev2" && values.split !== "test") throw new Error("--split takes dev, dev2 or test");
  if (values.split === "test" && values.prompt !== "v3") throw new Error("The test set is read once, with the frozen prompt v3");
  const limit = values.limit === undefined ? Infinity : Number(values.limit);
  if (limit !== Infinity && !(Number.isInteger(limit) && limit > 0)) throw new Error("--limit takes a whole number above 0");
  // Stored answers must stay traceable to the exact prompt text.
  const problem = frozenProblem(values.prompt);
  if (problem) throw new Error(problem);

  const listings = readLines<FrozenListing>(LISTINGS);
  if (listings.length === 0) throw new Error(`${LISTINGS} is missing: copy it from ~/job-radar or run \`npm run eval -- export\``);
  const file = `${DATA}/${ANSWERS_PREFIX}${values.prompt}.jsonl`;
  const check = () => {
    const texts = new Map(listings.map((listing) => [listing.job_id, listing.text]));
    const checked = readLines<OfflineAnswer>(file).map((answer) => keepSupported(answer, texts.get(answer.job_id) ?? ""));
    writeFileSync(file.replace(/\.jsonl$/, CHECKED_SUFFIX), checked.map((answer) => `${JSON.stringify(answer)}\n`).join(""));
    console.log(`${checked.length} saved answers checked against their listings`);
  };
  if (values["check-only"]) return check();
  const every = readdirSync(DATA)
    .filter((name) => name.startsWith(ANSWERS_PREFIX) && !name.endsWith(CHECKED_SUFFIX))
    .flatMap((name) => readLines<OfflineAnswer>(`${DATA}/${name}`));
  const used = neuronsToday(every, new Date());
  const left = unanswered(listings, values.split, readLines<OfflineAnswer>(file));
  if (values.split === "test") console.log(`test: ${left.length} of 124 still without an answer`);
  const todo = (values.split === "test" ? testListingsForNow(listings, every, new Date()) : left).slice(0, limit);
  console.log(`${values.split}: ${todo.length} listings to read with prompt ${values.prompt}; ${Math.round(used)} neurons used today, stops at ${NEURON_CAP}`);
  if (values["dry-run"] || todo.length === 0) return;

  if (existsSync(".env.local")) loadEnvFile(".env.local");
  const { CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: apiToken } = process.env;
  if (!accountId || !apiToken) throw new Error("CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN are needed in .env.local");

  const summary = await readOffline(todo, {
    llm: createCloudflareLlm({ accountId, apiToken }),
    // Cloudflare's daily limit is in neurons, not requests, so there is no request limit to count.
    limiter: new Limiter({ requestsPerMinute: REQUESTS_PER_MINUTE, requestsPerDay: Infinity, usedToday: 0, log: console.log }),
    prompt: loadPrompt(values.prompt),
    save: (answer) => appendFileSync(file, `${JSON.stringify(answer)}\n`),
    neuronsUsedToday: used,
    neuronCap: NEURON_CAP,
    atOnce: AT_ONCE,
    hideAnswers: values.split === "test",
    log: console.log,
  });
  check();
  const read = summary.done + summary.failed;
  console.log(
    `${summary.done} read, ${summary.failed} failed, ${summary.postponed} postponed; ${Math.round(summary.neuronsUsed)} neurons` +
      (read > 0 ? `, ${Math.round(summary.neuronsUsed / read)} per listing` : "") +
      (summary.stopReason ? `. Stopped early: ${summary.stopReason}; run it again after 00:00 UTC` : ""),
  );
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
