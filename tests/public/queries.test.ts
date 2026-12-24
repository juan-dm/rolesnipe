// How long the job list is kept. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { KEEP_FOR } from "../../lib/public/queries";

test("a change shows within 30 minutes, and the pages can still be built ahead of time", () => {
  assert.ok(KEEP_FOR.revalidate + KEEP_FOR.expire + KEEP_FOR.stale <= 30 * 60); // the list, the page, the browser
  assert.ok(KEEP_FOR.expire > KEEP_FOR.revalidate); // Next.js refuses anything else
  assert.ok(KEEP_FOR.expire >= 5 * 60 && KEEP_FOR.stale >= 5 * 60); // below this Next.js stops prerendering them
});
