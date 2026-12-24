// /demo-tracker shows made-up jobs and must never reach the live site. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { STATUSES } from "../lib/account/board";
import { demoCards } from "../lib/account/demo-cards";
import nextConfig from "../next.config";

describe("the demo tracker", () => {
  test("a build has no page for it", () => {
    assert.notEqual(process.env.NODE_ENV, "development");
    // What Next.js does: a file is a page only if it is called page.<one of these>.
    const pageNames = nextConfig.pageExtensions!.map((extension) => `page.${extension}`);
    assert.ok(pageNames.includes("page.tsx"));
    const files = readdirSync("app/demo-tracker");
    assert.ok(files.includes("page.local.tsx"));
    assert.deepEqual(files.filter((file) => pageNames.includes(file)), []);
  });
  test("every column has a card, and no card has a date in the future or a real link", () => {
    const cards = demoCards(new Date("2026-12-24T00:00:00Z"));
    assert.deepEqual(STATUSES.filter((status) => !cards.some((card) => card.status === status)), []);
    assert.ok(cards.every((card) => (card.applied_on ?? "") <= "2026-12-24" && card.apply_url === "https://example.com/"));
    assert.ok(cards.every((card) => (card.applied_on === null) === (card.status === "saved")));
  });
});
