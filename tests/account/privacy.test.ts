import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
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

test("launch keeps crawling without third-party extraction", () => {
  assert.throws(createLlm, /disabled/);
  const schedules = JSON.parse(readFileSync("vercel.json", "utf8")).schedules;
  assert.deepEqual(Object.keys(schedules).sort(), ["classify", "crawl"]);
  assert.equal(schedules.classify.function, "api/classify");
  // Vercel's Hobby plan refuses the whole deploy for any other jitter (docs/what-broke.md, 23 Dec).
  for (const { jitter } of Object.values(schedules) as { jitter?: number }[]) assert.ok(jitter === undefined || jitter === 15);
});

// /privacy promises anonymous counts only. Fail if the code could do more.
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    return e.isDirectory() ? sources(path) : /\.(ts|tsx)$/.test(e.name) ? [path] : [];
  });
}

test("analytics stays anonymous: no identify calls and anonymous init options", () => {
  const files = [...sources("app"), ...sources("lib"), "instrumentation-client.ts"];
  const people = /\b(identify|alias|group|setPersonProperties|setPersonPropertiesForFlags|register|register_once|reset)\s*\(/;
  for (const file of files) {
    const code = readFileSync(file, "utf8");
    if (!/posthog/i.test(code)) continue;
    assert.doesNotMatch(code, people, file + " calls a PostHog person or identity function");
  }
  // Only one file sends anything, and it sends a name with no details.
  const senders = files.filter((file) => /\.capture\s*\(/.test(readFileSync(file, "utf8")));
  assert.deepEqual(senders, ["instrumentation-client.ts"]);
  // Only the sign-up panel counts its Google button; the same button on /signin isn't counted.
  const counted = files.filter((file) => /<GoogleButton[^>]*track="signup_continue"/.test(readFileSync(file, "utf8")));
  assert.deepEqual(counted, [join("app", "_components", "SignupPanel.tsx")]);
  // The homepage animation overwrites whatever is marked data-count with a number, so tracking
  // must not borrow that name (it once turned the search bar into "NaN").
  for (const file of files) assert.doesNotMatch(readFileSync(file, "utf8"), /data-count="/, file + ": use data-track");
  const init = readFileSync("instrumentation-client.ts", "utf8");
  for (const option of [
    'cookieless_mode: "always"', 'person_profiles: "never"', "autocapture: false", "capture_pageleave: false",
    "capture_heatmaps: false", "capture_dead_clicks: false", "capture_exceptions: false", "capture_performance: false",
    "rageclick: false", "disable_session_recording: true", "disable_surveys: true", "advanced_disable_flags: true",
    "disable_external_dependency_loading: true", "before_send: anonymizeEvent", "posthog.capture(name, {}, {",
  ]) assert.ok(init.includes(option), "missing init option: " + option);
});
