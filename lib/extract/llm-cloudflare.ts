/**
 * Cloudflare Workers AI behind the extraction's own interface (llm.ts),
 * over its REST API. Only the scoring script (scripts/cloudflare-eval.ts)
 * uses it: nothing on the site or in the scheduled runs does (roadmap, A2).
 *
 * Docs read on 23 Dec 2026, all under developers.cloudflare.com/workers-ai:
 * features/json-mode, platform/errors, platform/pricing and the model's page.
 *
 * It asks for plain text and puts the answer's schema in the instructions,
 * instead of using Cloudflare's JSON mode. In JSON mode a different build of
 * the model answers ("llama-3.3-70b-json") and it got enum fields wrong: all 6
 * dev listings tried came back "graduate", 4 of them wrongly. In plain text
 * all 6 came back with the right level (docs/decisions.md, 23 Dec 2026).
 */
import { RateLimitError, TransientError, type Llm, type LlmReply, type Usage } from "./llm";

export const CLOUDFLARE_PROVIDER = "cloudflare";
export const LLAMA_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

/** Free allowance per account, in neurons (Cloudflare's unit of use). Resets at 00:00 UTC. */
export const FREE_NEURONS_PER_DAY = 10_000;

/** Published price of LLAMA_MODEL, in neurons per million tokens. */
const NEURONS_PER_MTOK = { input: 26_668, output: 204_805 };

/** Longest answer. Cloudflare's own default is 256, which would cut our JSON off. */
export const MAX_OUTPUT_TOKENS = 1_024;

const TIMEOUT_MS = 90_000;

/** What `usage` costs in neurons, from the published price. It matched the figure Cloudflare returned (97.79 on 23 Dec 2026). */
export function neurons(usage: Usage): number {
  return (usage.inputTokens * NEURONS_PER_MTOK.input + (usage.outputTokens + usage.thinkingTokens) * NEURONS_PER_MTOK.output) / 1_000_000;
}

/** The parts of a reply this file reads. `response` is an object when the whole answer is JSON, otherwise a string. */
type Body = {
  result?: {
    response?: unknown;
    choices?: { finish_reason?: string }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  } | null;
  errors?: { code?: number; message?: string }[];
};

export function createCloudflareLlm(options: { accountId: string; apiToken: string; fetch?: typeof fetch }): Llm {
  const send = options.fetch ?? fetch;
  const url = `https://api.cloudflare.com/client/v4/accounts/${options.accountId}/ai/run/${LLAMA_MODEL}`;
  return {
    provider: CLOUDFLARE_PROVIDER,
    model: LLAMA_MODEL,
    async generateJson(request, call) {
      let status: number;
      let text: string;
      try {
        const response = await send(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${options.apiToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [
              { role: "system", content: withSchema(request.system, request.jsonSchema) },
              { role: "user", content: request.user },
            ],
            max_tokens: MAX_OUTPUT_TOKENS,
            // The same listing should get the same answer. The default is 0.6.
            temperature: 0,
          }),
          signal: AbortSignal.timeout(Math.min(call?.timeoutMs ?? TIMEOUT_MS, TIMEOUT_MS)),
        });
        status = response.status;
        text = await response.text();
      } catch (err) {
        // No answer at all: no connection, or out of time.
        throw new TransientError(`Cloudflare request failed: ${err instanceof Error ? err.message : String(err)}`);
      }
      return readBody(status, text);
    },
  };
}

/** The instructions, then the shape the answer must have. extract.ts checks every answer against it. */
function withSchema(system: string, jsonSchema: Record<string, unknown>): string {
  return `${system}\n\n## Answer format\n\nAnswer with one JSON object and nothing else, with every field, in this JSON Schema:\n${JSON.stringify(jsonSchema)}`;
}

/** The JSON object inside a text answer: the model usually puts it in a ```json block. */
function onlyJson(text: string): string {
  const [start, end] = [text.indexOf("{"), text.lastIndexOf("}")];
  return start === -1 || end < start ? text : text.slice(start, end + 1);
}

/** Turns one HTTP answer into a reply, or throws the extraction's own error for it. */
export function readBody(status: number, text: string): LlmReply {
  let body: Body | null = null;
  try {
    body = JSON.parse(text) as Body;
  } catch {
    // Not JSON, such as a gateway's HTML error page: the status decides.
  }
  if (status !== 200) readError(status, body);
  if (!body?.result) throw new TransientError("Cloudflare 200: an answer without a result");

  const usage: Usage = {
    inputTokens: body.result.usage?.prompt_tokens ?? 0,
    outputTokens: body.result.usage?.completion_tokens ?? 0,
    thinkingTokens: 0,
  };
  const answer = body.result.response;
  const answerText = answer === null || answer === undefined ? null : typeof answer === "string" ? onlyJson(answer) : JSON.stringify(answer);
  const cutOff = body.result.choices?.[0]?.finish_reason === "length" || usage.outputTokens >= MAX_OUTPUT_TOKENS;
  return { text: answerText, problem: cutOff ? `the answer was cut off at ${MAX_OUTPUT_TOKENS} tokens` : null, usage };
}

/**
 * Two different things arrive as a 429, told apart by Cloudflare's own code:
 * 3036 is the day's free allowance used up (stop), 3040 is no capacity right
 * now (try again shortly).
 */
function readError(status: number, body: Body | null): never {
  const { code, message: said } = body?.errors?.[0] ?? {};
  const message = `Cloudflare ${status}${code ? ` (${code})` : ""}: ${said ?? "no message"}`.slice(0, 500);
  if (status === 429 && code !== 3040) {
    const daily = code === 3036;
    throw new RateLimitError(message, {
      kind: daily ? "per_day" : "unknown",
      retryAfterMs: null,
      limit: daily ? FREE_NEURONS_PER_DAY : null,
      quotaId: code ? String(code) : null,
    });
  }
  if (status === 429 || status === 408 || status >= 500) throw new TransientError(message);
  // A wrong token, an unknown model, a refused request: trying again won't help.
  throw new Error(message);
}
