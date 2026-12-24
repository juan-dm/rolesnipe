/**
 * Scores a model on the frozen eval listings without the database: listings
 * come from evals/data/listings.jsonl and answers go to a local file, in the
 * format evals/score.py reads. scripts/cloudflare-eval.ts runs it (roadmap, A2).
 *
 * Each answer is written as soon as it arrives, so a run that stops (the day's
 * free allowance, a lost connection) carries on later from the listings that
 * have no answer yet.
 */
import { neurons } from "../extract/llm-cloudflare";
import { extractText, type Extraction } from "../extract/extract";
import { NO_USAGE, addUsage, RateLimitError, TransientError, type Llm } from "../extract/llm";
import type { Prompt } from "../extract/prompts";
import { DailyLimitReached, type Limiter } from "../extract/rate-limit";
import { NO_FIELDS } from "../extract/run";
import type { AnswerLine } from "./run";

/** A line of evals/data/listings.jsonl. `text` is exactly what a model is sent. */
export type FrozenListing = { job_id: number; split: string; text: string };

/** A line of the answers file: what score.py needs, then what the listing cost. */
export type OfflineAnswer = AnswerLine & {
  tries: number;
  input_tokens: number;
  output_tokens: number;
  neurons: number;
  read_at: string;
};

export type OfflineSummary = {
  done: number;
  failed: number;
  /** Listings skipped after repeated server errors: they get no line, so the next run tries again. */
  postponed: number;
  neuronsUsed: number;
  stopReason: "daily_limit" | "rate_limit" | "neuron_cap" | null;
};

/** The set's listings that have no answer yet. A failed read counts as an answer, as in production. */
export function unanswered(listings: FrozenListing[], split: string, answers: { job_id: number }[]): FrozenListing[] {
  const have = new Set(answers.map((answer) => answer.job_id));
  return listings.filter((listing) => listing.split === split && !have.has(listing.job_id));
}

/** Neurons these answers used since 00:00 UTC, when Cloudflare's allowance resets. */
export function neuronsToday(answers: OfflineAnswer[], now: Date): number {
  const today = now.toISOString().slice(0, 10);
  return answers.filter((answer) => answer.read_at.slice(0, 10) === today).reduce((sum, answer) => sum + answer.neurons, 0);
}

/** Half of the 124 test listings: about 8,200 neurons, so one half fits in a day's free allowance. */
export const TEST_PER_DAY = 62;

/**
 * The test listings that may be read now (roadmap, A4): one half a day, and only on
 * a day whose allowance nothing else has used. Throws with the reason when none may.
 * `answers` is every answer in the model's files, so the day's other use shows.
 */
export function testListingsForNow(listings: FrozenListing[], answers: OfflineAnswer[], now: Date): FrozenListing[] {
  const test = new Set(listings.filter((listing) => listing.split === "test").map((listing) => listing.job_id));
  const today = answers.filter((answer) => answer.read_at.slice(0, 10) === now.toISOString().slice(0, 10));
  const readToday = today.filter((answer) => test.has(answer.job_id)).length;
  if (readToday < today.length) throw new Error("Today's allowance was used for something else. Read the test set after the reset: 00:00 UTC, 01:00 in Spain");
  const todo = unanswered(listings, "test", answers);
  if (todo.length > 0 && readToday >= TEST_PER_DAY) throw new Error("Today's half of the test set is read. The rest goes after the reset: 00:00 UTC, 01:00 in Spain");
  return todo.slice(0, TEST_PER_DAY - readToday);
}

export function offlineAnswer(llm: Llm, promptVersion: string, jobId: number, result: Extraction, readAt: Date): OfflineAnswer {
  const fields = result.ok ? result.fields : NO_FIELDS;
  return {
    job_id: jobId,
    prompt_version: promptVersion,
    provider: llm.provider,
    model: llm.model,
    error: result.ok ? null : result.error,
    level: fields.level,
    role_family: fields.role_family,
    cities: fields.cities,
    languages_required: fields.languages_required,
    stack: fields.stack,
    grad_year_min: fields.grad_year_min,
    grad_year_max: fields.grad_year_max,
    visa_sponsorship: fields.visa_sponsorship,
    tries: result.tries,
    input_tokens: result.usage.inputTokens,
    output_tokens: result.usage.outputTokens,
    neurons: Math.round(neurons(result.usage) * 10) / 10,
    read_at: readAt.toISOString(),
  };
}

/**
 * Reads `todo`, a few listings at a time, and hands each answer to `save`.
 * Stops, without an answer for the current listings, when the provider says
 * the day's allowance is used up or when our own count gets near `neuronCap`.
 * Our own cap matters because an account on a paid plan would be billed
 * instead of refused.
 */
export async function readOffline(
  todo: FrozenListing[],
  options: {
    llm: Llm;
    limiter: Limiter;
    prompt: Prompt;
    save: (answer: OfflineAnswer) => void;
    neuronsUsedToday: number;
    neuronCap: number;
    /** Listings read at the same time. */
    atOnce?: number;
    /** Leaves the answers out of the log: nobody looks at the test set's before all are read. */
    hideAnswers?: boolean;
    now?: () => Date;
    log?: (line: string) => void;
  },
): Promise<OfflineSummary> {
  const log = options.log ?? (() => {});
  const now = options.now ?? (() => new Date());
  const summary: OfflineSummary = { done: 0, failed: 0, postponed: 0, neuronsUsed: 0, stopReason: null };
  const queue = [...todo];
  let stopped = false;
  let reading = 0;
  let dearest = 0;

  async function readOne(listing: FrozenListing): Promise<void> {
    // Every reply counts, also one before an error that leaves the listing without an answer.
    let spent = NO_USAGE;
    const llm: Llm = {
      ...options.llm,
      async generateJson(request, call) {
        const reply = await options.llm.generateJson(request, call);
        spent = addUsage(spent, reply.usage);
        return reply;
      },
    };
    try {
      const result = await extractText(listing.text, { llm, limiter: options.limiter, prompt: options.prompt });
      const answer = offlineAnswer(llm, options.prompt.version, listing.job_id, result, now());
      options.save(answer);
      if (result.ok) summary.done++;
      else summary.failed++;
      log(
        `  ${listing.job_id} → ${result.ok ? (options.hideAnswers ? "read" : `${answer.level}, ${answer.role_family}`) : `failed: ${result.error}`} ` +
          `(${answer.input_tokens} in, ${answer.output_tokens} out, ${answer.neurons} neurons)`,
      );
    } catch (err) {
      if (err instanceof TransientError) {
        summary.postponed++;
        log(`  ${listing.job_id} → postponed: ${err.message}`);
        return;
      }
      stopped = true;
      if (!(err instanceof DailyLimitReached || err instanceof RateLimitError)) throw err;
      summary.stopReason = err instanceof DailyLimitReached ? "daily_limit" : "rate_limit";
      log(`  stopped: ${err.message}`);
    } finally {
      const used = neurons(spent);
      summary.neuronsUsed += used;
      dearest = Math.max(dearest, used);
    }
  }

  async function worker(): Promise<void> {
    while (!stopped && queue.length > 0) {
      // Room for this listing and those still being read, each as dear as the dearest so far.
      if (options.neuronsUsedToday + summary.neuronsUsed + dearest * (reading + 1) >= options.neuronCap) {
        summary.stopReason ??= "neuron_cap";
        stopped = true;
        return;
      }
      reading++;
      try {
        await readOne(queue.shift()!);
      } finally {
        reading--;
      }
    }
  }
  await Promise.all(Array.from({ length: options.atOnce ?? 1 }, worker));
  return summary;
}
