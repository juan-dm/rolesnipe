// Tests for the Cloudflare client (lib/extract/llm-cloudflare.ts) and the offline
// scoring loop (lib/eval/offline.ts), with made-up replies. No request is sent.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { neuronsToday, readOffline, testListingsForNow, unanswered, TEST_PER_DAY, type OfflineAnswer } from "../../lib/eval/offline";
import { RateLimitError, TransientError } from "../../lib/extract/llm";
import { createCloudflareLlm, LLAMA_MODEL, MAX_OUTPUT_TOKENS, neurons, readBody } from "../../lib/extract/llm-cloudflare";
import { loadPrompt } from "../../lib/extract/prompts";
import { Limiter } from "../../lib/extract/rate-limit";

const fields = {
  level: "intern", role_family: "swe", cities: ["Berlin"], work_mode: "hybrid", grad_year_min: null, grad_year_max: null,
  languages_required: ["en"], duration_months: 6, start_date: null, visa_sponsorship: "not_stated", student_agreement: "not_stated",
  deadline: null, salary_min: null, salary_max: null, salary_currency: null, salary_period: null, stack: ["Python"],
};
const usage = { prompt_tokens: 4000, completion_tokens: 200 };
const good = (response: unknown = fields) => ({ status: 200, body: { result: { response, usage }, success: true, errors: [] } });
const refused = (status: number, code: number, message: string) => ({ status, body: { result: null, success: false, errors: [{ code, message }] } });
const dailyLimit = refused(429, 3036, "You have used up your daily free allocation of 10,000 neurons.");

/** A client whose fetch gives these replies in order, and what it was sent. */
function client(replies: ({ status: number; body: unknown } | Error)[]) {
  const sent: { url: string; init: RequestInit }[] = [];
  const llm = createCloudflareLlm({
    accountId: "acc", apiToken: "secret-token",
    fetch: (async (url: string, init: RequestInit) => {
      sent.push({ url, init });
      const next = replies.shift();
      if (!next) throw new Error("no more fake replies");
      if (next instanceof Error) throw next;
      return new Response(typeof next.body === "string" ? next.body : JSON.stringify(next.body), { status: next.status });
    }) as typeof fetch,
  });
  return { llm, sent };
}
const request = { system: "rules", user: "listing", jsonSchema: { type: "object" } };

describe("the Cloudflare client", () => {
  test("a good answer: the JSON as text, with its tokens, whether it comes as an object, a string or a ```json block", async () => {
    const { llm, sent } = client([good(), good(JSON.stringify(fields)), good("Here it is:\n```json\n" + JSON.stringify(fields, null, 2) + "\n```")]);
    for (let i = 0; i < 3; i++) {
      const reply = await llm.generateJson(request);
      assert.deepEqual(JSON.parse(reply.text ?? ""), fields);
      assert.equal(reply.problem, null);
      assert.deepEqual(reply.usage, { inputTokens: 4000, outputTokens: 200, thinkingTokens: 0 });
    }
    assert.ok(sent[0].url.endsWith(`/accounts/acc/ai/run/${LLAMA_MODEL}`));
    const body = JSON.parse(String(sent[0].init.body));
    // Not Cloudflare's JSON mode: it answers with another build of the model, which gets fields wrong.
    assert.equal(body.response_format, undefined);
    assert.ok(body.messages[0].content.startsWith("rules") && body.messages[0].content.endsWith('{"type":"object"}'));
    assert.equal(body.max_tokens, MAX_OUTPUT_TOKENS);
  });

  test("an answer that reached the longest length is cut off", () => {
    const reply = readBody(200, JSON.stringify({ result: { response: "{", usage: { prompt_tokens: 1, completion_tokens: MAX_OUTPUT_TOKENS } } }));
    assert.match(reply.problem ?? "", /cut off/);
  });

  test("the daily limit and 'no capacity right now' are both a 429, told apart by Cloudflare's code", async () => {
    const { llm } = client([dailyLimit, refused(429, 3040, "Capacity temporarily exceeded, please try again.")]);
    await assert.rejects(llm.generateJson(request), (err) => err instanceof RateLimitError && err.kind === "per_day" && err.limit === 10_000);
    await assert.rejects(llm.generateJson(request), TransientError);
  });

  test("timeouts, lost connections and server errors may pass if tried again", async () => {
    const timeout = new Error("The operation timed out");
    timeout.name = "TimeoutError";
    const { llm } = client([timeout, refused(408, 3007, "Request timeout"), { status: 502, body: "<html>Bad gateway</html>" }]);
    for (let i = 0; i < 3; i++) await assert.rejects(llm.generateJson(request), TransientError);
  });

  test("a wrong token stops the run, and the token is never in the message", async () => {
    const { llm } = client([refused(401, 10000, "Authentication error")]);
    await assert.rejects(llm.generateJson(request), (err: Error) =>
      !(err instanceof TransientError) && !(err instanceof RateLimitError) && err.message === "Cloudflare 401 (10000): Authentication error");
  });

  test("neurons follow the published price", () => {
    assert.equal(Math.round(neurons({ inputTokens: 1_000_000, outputTokens: 1_000_000, thinkingTokens: 0 })), 26_668 + 204_805);
  });
});

describe("the test set: read once, half a day (A4)", () => {
  const listings = Array.from({ length: 125 }, (_, i) => ({ job_id: i, split: i === 0 ? "dev2" : "test", text: "" }));
  const read = (ids: number[], read_at: string) => ids.map((job_id) => ({ job_id, read_at, neurons: 130 }) as OfflineAnswer);
  const ids = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
  const night1 = new Date("2026-12-25T00:10:00Z");
  const night2 = new Date("2026-12-26T00:10:00Z");
  const dev2 = read([0], "2026-12-24T09:35:00Z");
  const half = read(ids(1, TEST_PER_DAY), "2026-12-25T00:11:00Z");

  test("not before the reset, while the day's allowance is partly used", () =>
    assert.throws(() => testListingsForNow(listings, dev2, new Date("2026-12-24T23:59:00Z")), /after the reset/));

  test("one half a night, and the second night reads exactly the rest", () => {
    assert.deepEqual(testListingsForNow(listings, dev2, night1).map((l) => l.job_id), ids(1, 62));
    assert.throws(() => testListingsForNow(listings, [...dev2, ...half], new Date("2026-12-25T23:30:00Z")), /half of the test set is read/);
    assert.deepEqual(testListingsForNow(listings, [...dev2, ...half], night2).map((l) => l.job_id), ids(63, 62));
  });

  test("a half that stopped early is finished the same night, and nothing is read twice", () => {
    assert.deepEqual(testListingsForNow(listings, half.slice(0, 60), night1).map((l) => l.job_id), [61, 62]);
    assert.deepEqual(testListingsForNow(listings, [...half, ...read(ids(63, 62), "2026-12-26T00:11:00Z")], night2), []);
  });

  test("the log shows no answers", async () => {
    const lines: string[] = [];
    await readOffline([listings[1]], {
      llm: client([good()]).llm, limiter: new Limiter({ requestsPerMinute: 60, requestsPerDay: Infinity, usedToday: 0 }),
      prompt: loadPrompt("v3"), save: () => {}, neuronsUsedToday: 0, neuronCap: 9_700, hideAnswers: true, log: (line) => lines.push(line),
    });
    assert.match(lines.join("\n"), /1 → read \(/);
    assert.doesNotMatch(lines.join("\n"), /intern/);
  });
});

describe("scoring without the database", () => {
  const now = () => new Date("2026-12-23T21:00:00Z");
  const listings = [1, 2, 3].map((job_id) => ({ job_id, split: "dev", text: `Title: job ${job_id}` }));
  function run(replies: Parameters<typeof client>[0], extra: { neuronsUsedToday?: number; neuronCap?: number } = {}) {
    const { llm, sent } = client(replies);
    const saved: OfflineAnswer[] = [];
    const limiter = new Limiter({ requestsPerMinute: 60, requestsPerDay: Infinity, usedToday: 0, sleep: async () => {} });
    const summary = readOffline(listings, {
      llm, limiter, prompt: loadPrompt("v3"), save: (answer) => saved.push(answer),
      neuronsUsedToday: extra.neuronsUsedToday ?? 0, neuronCap: extra.neuronCap ?? 9_700, now,
    });
    return { summary, saved, sent };
  }

  test("each answer is saved with the model, its tokens and its neurons", async () => {
    const { summary, saved } = run([good(), good(), good()]);
    assert.equal((await summary).done, 3);
    const { provider, model, level, input_tokens, output_tokens, neurons: used, read_at } = saved[0];
    assert.deepEqual(
      { provider, model, level, input_tokens, output_tokens, used, read_at },
      { provider: "cloudflare", model: LLAMA_MODEL, level: "intern", input_tokens: 4000, output_tokens: 200, used: 147.6, read_at: "2026-12-23T21:00:00.000Z" },
    );
  });

  test("broken JSON is asked for once more, then saved as a failed read with both tries counted", async () => {
    const { summary, saved } = run([good("{oops"), good("{oops"), good("{oops"), good(), good()]);
    const result = await summary;
    assert.deepEqual([result.done, result.failed], [2, 1]);
    assert.match(saved[0].error ?? "", /wasn't JSON/);
    assert.equal(saved[0].input_tokens, 8000);
    assert.equal(saved[1].tries, 2);
  });

  test("the daily limit stops the run: earlier answers stay, the current listing gets none", async () => {
    const { summary, saved, sent } = run([good(), dailyLimit]);
    assert.equal((await summary).stopReason, "daily_limit");
    assert.deepEqual(saved.map((answer) => answer.job_id), [1]);
    assert.equal(sent.length, 2);
  });

  test("several at once: every listing is read once, and a daily limit still stops the rest", async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ job_id: i, split: "dev", text: `Title: ${i}` }));
    const read = async (replies: Parameters<typeof client>[0]) => {
      const { llm, sent } = client(replies);
      const saved: number[] = [];
      const summary = await readOffline(many, {
        llm, limiter: new Limiter({ requestsPerMinute: 60_000, requestsPerDay: Infinity, usedToday: 0, sleep: async () => {} }),
        prompt: loadPrompt("v3"), save: (answer) => saved.push(answer.job_id), neuronsUsedToday: 0, neuronCap: 9_700, atOnce: 5, now,
      });
      return { summary, saved: saved.sort((a, b) => a - b), requests: sent.length };
    };
    assert.deepEqual((await read(many.map(() => good()))).saved, many.map((listing) => listing.job_id));
    const limited = await read([good(), good(), ...many.map(() => dailyLimit)]);
    assert.equal(limited.summary.stopReason, "daily_limit");
    assert.ok(limited.requests <= 7, `${limited.requests} requests`);
  });

  test("it stops by itself before the free allowance runs out", async () => {
    const { summary, saved } = run([good(), good(), good()], { neuronsUsedToday: 9_500, neuronCap: 9_700 });
    assert.equal((await summary).stopReason, "neuron_cap");
    assert.equal(saved.length, 1);
  });

  test("server errors leave the listing for the next run", async () => {
    const down = { status: 503, body: "{}" };
    const { summary, saved } = run([down, down, down, good(), good()]);
    assert.equal((await summary).postponed, 1);
    assert.deepEqual(saved.map((answer) => answer.job_id), [2, 3]);
  });

  test("the next run carries on from what has no answer, in the set asked for", () => {
    const all = [...listings, { job_id: 9, split: "test", text: "" }];
    assert.deepEqual(unanswered(all, "dev", [{ job_id: 2 }]).map((listing) => listing.job_id), [1, 3]);
  });

  test("today's neurons are counted from 00:00 UTC", () => {
    const at = (read_at: string, used: number) => ({ read_at, neurons: used }) as OfflineAnswer;
    assert.equal(neuronsToday([at("2026-12-22T23:59:00Z", 5), at("2026-12-23T00:01:00Z", 7)], now()), 7);
  });
});
