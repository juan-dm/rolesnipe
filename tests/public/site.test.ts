// Moving the site to its own domain. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_HOST, liveHosts, movedRedirects } from "../../lib/public/site";

describe("moving to a new address", () => {
  test("nothing redirects while the site is on its first address", () => {
    assert.deepEqual(movedRedirects(`https://${FIRST_HOST}`), []);
    assert.deepEqual(liveHosts(`https://${FIRST_HOST}`), [FIRST_HOST]);
  });
  test("after the move, only the first address redirects, to the same page", () => {
    const [redirect, ...others] = movedRedirects("https://new.test");
    assert.equal(others.length, 0);
    assert.deepEqual(redirect.has, [{ type: "host", value: "rolesnipe\\.vercel\\.app" }]);
    assert.equal(redirect.destination, "https://new.test/:path");
    assert.deepEqual(liveHosts("https://new.test"), ["new.test", FIRST_HOST]);
  });
  test("the scheduled jobs under /api are never redirected", () => {
    const [{ source }] = movedRedirects("https://new.test");
    const pattern = new RegExp(`^/${source.replace("/:path", "")}$`);
    assert.ok(!pattern.test("/api/crawl") && !pattern.test("/api/classify"));
    assert.ok(pattern.test("/") && pattern.test("/jobs/data/berlin") && pattern.test("/apiary"));
  });
});
