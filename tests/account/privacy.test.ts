import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { POST } from "../../app/api/account/privacy/route";
import { createLlm } from "../../lib/extract/run";

const request = (type: string) => new Request("https://example.org/api/account/privacy?type=" + type, {
  method: "POST", headers: { authorization: "Bearer mock-session" },
  body: JSON.stringify({ user_id: "ignored", reply_email: "ignored@example.org" }),
});

test("privacy requests require a session and a known purpose", async () => {
  assert.equal((await POST(new Request("https://example.org"))).status, 401);
  assert.equal((await POST(request("other"))).status, 400);
});

test("only Supabase-confirmed contact details enter the queue", async (t) => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.org";
  process.env.SUPABASE_SECRET_KEY = "test-only";
  let verified = false;
  let outcome = "";
  const rows: unknown[] = [];
  t.mock.method(globalThis, "fetch", async (input: string, init: RequestInit) => {
    if (String(input).endsWith("/auth/v1/user")) {
      return Response.json({ id: "verified", email: "private@example.org", email_confirmed_at: verified ? "2026-01-01" : null });
    }
    assert.match(String(input), /privacy_requests/);
    rows.push(JSON.parse(String(init.body)));
    return outcome ? Response.json({ code: outcome }, { status: 409 }) : new Response(null, { status: 201 });
  });
  assert.equal((await POST(request("contact"))).status, 401);
  assert.equal(rows.length, 0);
  verified = true;
  assert.equal((await POST(request("analytics_erasure"))).status, 202);
  assert.deepEqual(rows, [{ user_id: "verified", reply_email: "private@example.org", request_type: "analytics_erasure" }]);
  outcome = "23505";
  assert.equal((await POST(request("analytics_erasure"))).status, 202);
  outcome = "unknown";
  assert.equal((await POST(request("contact"))).status, 503);
});

test("launch keeps crawling without third-party extraction or PostHog", () => {
  assert.throws(createLlm, /disabled/);
  const schedules = JSON.parse(readFileSync("vercel.json", "utf8")).schedules;
  assert.deepEqual(Object.keys(schedules).sort(), ["classify", "crawl"]);
  assert.equal(schedules.classify.function, "api/classify");
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).dependencies["posthog-js"], undefined);
});
