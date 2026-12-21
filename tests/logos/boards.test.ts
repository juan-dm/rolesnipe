import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { boardLogoCandidates, boardPageUrl } from "../../lib/logos/boards";

describe("boardPageUrl", () => {
  it("builds each platform's public board address", () => {
    assert.equal(boardPageUrl("greenhouse", "acme"), "https://job-boards.greenhouse.io/acme");
    assert.equal(boardPageUrl("lever", "acme"), "https://jobs.lever.co/acme");
    assert.equal(boardPageUrl("ashby", "acme"), "https://jobs.ashbyhq.com/acme");
    assert.equal(boardPageUrl("personio", "acme"), "https://acme.jobs.personio.de/");
    assert.equal(boardPageUrl("recruitee", "acme"), "https://acme.recruitee.com/");
    assert.equal(boardPageUrl("teamtailor", "acme"), "https://acme.teamtailor.com/");
    assert.equal(boardPageUrl("workable", "acme"), null);
  });
});

describe("boardLogoCandidates", () => {
  const page = "https://jobs.lever.co/acme";
  it("prefers the company's logo image and skips the platform's own mark", () => {
    const html = `<img alt="Lever logo" src="/img/lever-logo-refresh.svg" class="footer-logo">
      <img alt="Acme logo" src="https://lever-client-logos.s3.amazonaws.com/acme.png">
      <img alt="Powered by Personio" class="footer-logo-img" src="https://assets.cdn.personio.de/brandmark.png">`;
    assert.deepEqual(boardLogoCandidates(html, page).map((c) => c.url), ["https://lever-client-logos.s3.amazonaws.com/acme.png"]);
  });
  it("reads Ashby's square logo from the embedded JSON before the wordmark", () => {
    const html = `<script>{"logoWordmarkImageUrl":"https://app.ashbyhq.com/w.png","logoSquareImageUrl":"https://app.ashbyhq.com/s.png"}</script>`;
    assert.deepEqual(boardLogoCandidates(html, page).map((c) => c.url), ["https://app.ashbyhq.com/s.png", "https://app.ashbyhq.com/w.png"]);
  });
  it("uses a logo-named og:image, and icon links last; ignores http", () => {
    const html = `<meta property="og:image" content="https://x.test/logo-big.png"><link rel="icon" href="/fav.png"><img alt="logo" src="http://x.test/insecure.png">`;
    assert.deepEqual(boardLogoCandidates(html, "https://x.test/").map((c) => c.why), ["og-logo", "favicon"]);
  });
});
