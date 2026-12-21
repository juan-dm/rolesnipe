// Tests for lib/logos/icons.ts. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { cleanSvg, iconCandidates } from "../../lib/logos/icons";

const PAGE = "https://example.test/en/";

describe("iconCandidates", () => {
  test("SVG beats apple-touch-icon beats big PNG beats ico", () => {
    const html = `<head>
      <link rel="icon" href="/f.ico">
      <link rel="icon" type="image/png" sizes="32x32" href="/32.png">
      <link rel="icon" type="image/png" sizes="192x192" href="/192.png">
      <link rel="apple-touch-icon" sizes="180x180" href="/apple.png">
      <link rel="icon" type="image/svg+xml" href="/logo.svg"></head>`;
    assert.deepEqual(iconCandidates(html, PAGE).map((c) => c.url.replace("https://example.test", "")), ["/logo.svg", "/apple.png", "/192.png", "/32.png", "/f.ico"]);
  });
  test("resolves relative links, skips http: and duplicates", () => {
    const html = `<link rel="shortcut icon" href="icon.png"><link rel="icon" href="icon.png"><link rel="icon" href="http://example.test/x.png">`;
    assert.deepEqual(iconCandidates(html, PAGE).map((c) => c.url), ["https://example.test/en/icon.png"]);
  });
  test("ignores stylesheets and a page with no icons", () => {
    assert.deepEqual(iconCandidates(`<link rel="stylesheet" href="/a.css">`, PAGE), []);
  });
});

describe("cleanSvg", () => {
  test("removes scripts, handlers and external links", () => {
    const out = cleanSvg(`<svg viewBox="0 0 10 10" onload="x()"><script>alert(1)</script><a href="https://evil.test"><path d="M0 0"/></a></svg>`);
    assert.ok(out && !/script|onload|evil/.test(out));
  });
  test("rejects embedded bitmaps and non-SVG", () => {
    assert.equal(cleanSvg(`<svg viewBox="0 0 1 1"><image href="data:image/png;base64,AAA"/></svg>`), null);
    assert.equal(cleanSvg("<html></html>"), null);
  });
  test("adds a viewBox from width and height, or rejects when it can't", () => {
    assert.match(cleanSvg(`<svg width="20" height="10"><path d="M0 0"/></svg>`) ?? "", /viewBox="0 0 20 10"/);
    assert.equal(cleanSvg(`<svg><path d="M0 0"/></svg>`), null);
  });
});
