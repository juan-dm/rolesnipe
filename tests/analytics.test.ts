// Tests for lib/analytics.ts. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { CaptureResult } from "posthog-js";
import { anonymizeEvent, COUNTED, heardFrom } from "../lib/analytics";

const pageview = (properties: Record<string, unknown>, extra: object = {}) =>
  ({ uuid: "u", event: "$pageview", properties, ...extra }) as CaptureResult;

describe("anonymizeEvent", () => {
  test("handles missing input", () => {
    assert.equal(anonymizeEvent(null), null);
    assert.equal(anonymizeEvent({ uuid: "u", event: "$pageview" } as CaptureResult), null);
  });

  test("drops everything except page views and our own counts", () => {
    for (const name of ["$autocapture", "$pageleave", "$identify", "$set", "$exception", "signed_in_visit", "heard_", "heard_from", "heard_secret words"]) {
      assert.equal(anonymizeEvent({ uuid: "u", event: name, properties: {} }), null);
    }
  });

  test("a count never carries words, a job or an address query", () => {
    for (const name of COUNTED) {
      const out = anonymizeEvent({
        uuid: "u", event: name,
        properties: {
          token: "phc_test", distinct_id: "$posthog_cookieless", utm_source: "reddit",
          $current_url: "https://rolesnipe.vercel.app/search?q=secret+words&job=12", $pathname: "/search",
          q: "secret words", title: "secret words", job: 12, url: "https://employer.test/12",
        },
      } as CaptureResult);
      assert.ok(out);
      assert.deepEqual(out.properties, {
        token: "phc_test", distinct_id: "$posthog_cookieless", utm_source: "reddit",
        $current_url: "https://rolesnipe.vercel.app/search", $pathname: "/search",
      });
    }
  });

  test("drops the sign-in return page", () => {
    assert.equal(anonymizeEvent(pageview({ $current_url: "https://rolesnipe.vercel.app/auth/callback?code=abc" })), null);
    assert.equal(anonymizeEvent(pageview({ $pathname: "/auth/callback" })), null);
    assert.ok(anonymizeEvent(pageview({ $current_url: "https://rolesnipe.vercel.app/auth/callbackish" })));
    assert.ok(anonymizeEvent(pageview({ $current_url: "https://rolesnipe.vercel.app/jobs?next=/auth/callback" })));
  });

  test("a new account is counted on the sign-in return page, without the code in its address", () => {
    const properties = { token: "phc_test", $current_url: "https://rolesnipe.vercel.app/auth/callback?code=secret", $pathname: "/auth/callback", user_id: "u1" };
    const out = anonymizeEvent({ uuid: "u", event: "signup_done", properties } as unknown as CaptureResult);
    assert.deepEqual(out?.properties, { token: "phc_test", $current_url: "https://rolesnipe.vercel.app/auth/callback", $pathname: "/auth/callback" });
    assert.equal(anonymizeEvent({ uuid: "u", event: "search", properties } as unknown as CaptureResult), null);
  });

  test("only our own fixed answers count as an answer", () => {
    assert.equal(heardFrom("heard_friend"), "heard_friend");
    for (const other of ["friend", "search", "heard_", "", null, undefined, { key: "heard_friend" }]) assert.equal(heardFrom(other), null);
  });

  test("removes query and hash from every URL value, including the referrer", () => {
    const out = anonymizeEvent(pageview({
      $current_url: "https://rolesnipe.vercel.app/jobs?q=python&grad=2027#top",
      $referrer: "https://rolesnipe.vercel.app/auth/callback?code=secret",
      $session_entry_url: "https://rolesnipe.vercel.app/?langs=es",
      $initial_current_url: "https://rolesnipe.vercel.app/?q=x",
      $initial_referrer: "$direct",
      $pathname: "/jobs",
    }));
    assert.ok(out);
    assert.deepEqual(out.properties, {
      $current_url: "https://rolesnipe.vercel.app/jobs",
      $referrer: "https://rolesnipe.vercel.app/auth/callback",
      $session_entry_url: "https://rolesnipe.vercel.app/",
      $initial_current_url: "https://rolesnipe.vercel.app/",
      $initial_referrer: "$direct",
      $pathname: "/jobs",
    });
  });

  test("removes person properties and ad click ids", () => {
    const out = anonymizeEvent(pageview(
      { $current_url: "https://x.test/", ph_keyword: "typed words", gclid: "g", fbclid: "f", msclkid: "m", $set: { a: 1 }, $set_once: { b: 2 } },
      { $set: { a: 1 }, $set_once: { b: 2 }, $unset: ["c"] },
    ));
    assert.ok(out);
    assert.deepEqual(Object.keys(out.properties), ["$current_url"]);
    assert.equal("$set" in out || "$set_once" in out || "$unset" in out, false);
  });

  test("keeps what PostHog's cookieless counting needs, and does not change its input", () => {
    const input = pageview({
      token: "phc_test", distinct_id: "$posthog_cookieless", $cookieless_mode: true, $config_defaults: "2026-08-30",
      $host: "rolesnipe.vercel.app", $raw_user_agent: "UA", $current_url: "https://x.test/a?b=1",
    }, { $set: { a: 1 } });
    const copy = structuredClone(input);
    const out = anonymizeEvent(input);
    assert.ok(out);
    for (const k of ["token", "distinct_id", "$cookieless_mode", "$config_defaults", "$host", "$raw_user_agent"]) {
      assert.deepEqual(out.properties[k], input.properties[k]);
    }
    assert.deepEqual(input, copy);
  });
});
