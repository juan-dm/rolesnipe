// Tests for lib/logos/robots.ts. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { robotsAllows } from "../../lib/logos/robots";

const BOT = "RoleSnipeBot/0.1 (+https://example.test)";

describe("robotsAllows", () => {
  test("empty file allows everything", () => assert.equal(robotsAllows("", BOT, "/"), true));
  test("Disallow: / blocks everything for *", () => assert.equal(robotsAllows("User-agent: *\nDisallow: /", BOT, "/x.png"), false));
  test("longest rule wins, Allow wins a tie", () => {
    const txt = "User-agent: *\nDisallow: /img/\nAllow: /img/logo.svg";
    assert.equal(robotsAllows(txt, BOT, "/img/logo.svg"), true);
    assert.equal(robotsAllows(txt, BOT, "/img/other.png"), false);
    assert.equal(robotsAllows("User-agent: *\nAllow: /a\nDisallow: /a", BOT, "/a"), true);
  });
  test("our own group beats *", () => {
    const txt = "User-agent: *\nDisallow: /\n\nUser-agent: RoleSnipeBot\nAllow: /";
    assert.equal(robotsAllows(txt, BOT, "/"), true);
  });
  test("a blocked bot group blocks us even if * allows", () => {
    assert.equal(robotsAllows("User-agent: rolesnipebot\nDisallow: /\nUser-agent: *\nAllow: /", BOT, "/"), false);
  });
  test("wildcards and end anchor", () => {
    const txt = "User-agent: *\nDisallow: /*.png$";
    assert.equal(robotsAllows(txt, BOT, "/a/b.png"), false);
    assert.equal(robotsAllows(txt, BOT, "/a/b.png?x=1"), true);
  });
  test("an empty Disallow allows", () => assert.equal(robotsAllows("User-agent: *\nDisallow:", BOT, "/x"), true));
});
