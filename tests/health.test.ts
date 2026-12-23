import assert from "node:assert/strict";
import { test } from "node:test";
import { healthProblems, type HealthFacts } from "../lib/health";

const now = Date.parse("2026-12-24T12:00:00Z");
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
const fine: HealthFacts = {
  lastCrawl: ago(44), failedCrawls24h: 0, staleBoards: [], lastClassify: ago(74),
  failedClassify24h: 0, aiRuns24h: 0, privacyRequests: 0,
};

test("a normal day has nothing to report, even with both schedules 15 minutes late", () => {
  assert.deepEqual(healthProblems(fine, now), []);
});

test("each problem gets its own line", () => {
  const cases: [Partial<HealthFacts>, RegExp][] = [
    [{ lastCrawl: ago(61) }, /No crawl since/],
    [{ lastCrawl: null }, /No crawl since ever/],
    [{ lastClassify: ago(91) }, /No classify run/],
    [{ lastClassify: null }, /No classify run since ever/],
    [{ failedCrawls24h: 2 }, /2 crawl run/],
    [{ failedClassify24h: 1 }, /1 classify run/],
    [{ staleBoards: ["Adyen"] }, /Adyen/],
    [{ aiRuns24h: 1 }, /must stay off/],
    [{ privacyRequests: 1 }, /privacy request/],
  ];
  for (const [change, expected] of cases) {
    const found = healthProblems({ ...fine, ...change }, now);
    assert.equal(found.length, 1);
    assert.match(found[0], expected);
  }
});

test("privacy requests come first", () => {
  assert.match(healthProblems({ ...fine, lastCrawl: null, privacyRequests: 3 }, now)[0], /^3 privacy/);
});
