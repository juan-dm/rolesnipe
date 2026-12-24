import assert from "node:assert/strict";
import { test } from "node:test";
import { activeWeekMarker } from "../../lib/account/active-week";

/** A marker on a clock we set, that answers each request with the next of `answers` (then with success). */
function setup(...answers: ({ code?: string } | null)[]) {
  const state = { time: Date.parse("2026-12-20T22:00:00Z"), requests: 0 }; // a Sunday evening
  const visit = activeWeekMarker(async () => ({ error: answers[state.requests++] ?? null }), () => state.time);
  return { state, visit };
}

test("many visits in a week send one request, and a tab left open counts the next week too", async () => {
  const { state, visit } = setup();
  await Promise.all([visit("a"), visit("a")]);
  await visit("a");
  assert.equal(state.requests, 1);
  state.time = Date.parse("2026-12-21T00:00:00Z"); // Monday
  await visit("a");
  await visit("a");
  assert.equal(state.requests, 2);
});

test("someone else signing in on the same page is counted", async () => {
  const { state, visit } = setup();
  await visit("a");
  await visit("b");
  assert.equal(state.requests, 2);
});

test("a failed request is tried again after a minute, not at every key press", async () => {
  const { state, visit } = setup({}, {});
  for (let key = 0; key < 20; key++) await visit("a");
  assert.equal(state.requests, 1);
  state.time += 60_000;
  for (let key = 0; key < 20; key++) await visit("a");
  assert.equal(state.requests, 2);
  state.time += 60_000;
  await visit("a");
  await visit("a");
  assert.equal(state.requests, 3); // this one worked, so no more this week
  state.time += 60_000;
  await visit("a");
  assert.equal(state.requests, 3);
});

test("a failed request for one person doesn't hold up the next one", async () => {
  const { state, visit } = setup({});
  await visit("a");
  await visit("b");
  assert.equal(state.requests, 2);
});

test("before the migration is applied it asks once, not at every visit", async () => {
  const { state, visit } = setup({ code: "PGRST202" });
  await visit("a");
  await visit("a");
  assert.equal(state.requests, 1);
});
