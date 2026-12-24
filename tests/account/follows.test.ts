import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { FOLLOWS_ON, isFollowing, readFollows, setFollowing } from "../../lib/account/follows";

type Answer = { data?: unknown; error?: { code: string } | null };

/** A stand-in for the database: gives `answer` to any call and writes down what was asked. */
function fakeDb(answer: Answer) {
  const asked: unknown[][] = [];
  const query: object = new Proxy(
    {},
    {
      get(_target, name) {
        if (name === "then") return (done: (value: Answer) => void) => done({ data: null, error: null, ...answer });
        return (...args: unknown[]) => {
          asked.push([name, ...args]);
          return query;
        };
      },
    },
  );
  return { db: query as SupabaseClient, asked };
}

describe("following a company", () => {
  it("is hidden unless it is switched on", () => {
    assert.equal(FOLLOWS_ON, false);
  });

  it("lists the followed companies by name", async () => {
    const { db, asked } = fakeDb({
      data: [{ companies: { id: 2, name: "Zeta", slug: "zeta" } }, { companies: { id: 1, name: "Acme", slug: "acme" } }, { companies: null }],
    });
    assert.deepEqual((await readFollows(db, "me"))?.map((c) => c.name), ["Acme", "Zeta"]);
    assert.deepEqual(asked.at(-1), ["eq", "user_id", "me"]);
  });

  it("says it doesn't know when the table can't be read, for example before it exists", async () => {
    const { db } = fakeDb({ error: { code: "PGRST205" } });
    assert.equal(await readFollows(db, "me"), null);
    assert.equal(await isFollowing(db, "me", 1), null);
  });

  it("knows whether one company is followed", async () => {
    assert.equal(await isFollowing(fakeDb({ data: { company_id: 1 } }).db, "me", 1), true);
    assert.equal(await isFollowing(fakeDb({ data: null }).db, "me", 1), false);
  });

  it("follows as the signed-in person, and twice is still a success", async () => {
    const { db, asked } = fakeDb({});
    assert.equal(await setFollowing(db, "me", 7, true), true);
    assert.deepEqual(asked, [["from", "followed_companies"], ["insert", { user_id: "me", company_id: 7 }]]);
    assert.equal(await setFollowing(fakeDb({ error: { code: "23505" } }).db, "me", 7, true), true);
    assert.equal(await setFollowing(fakeDb({ error: { code: "42501" } }).db, "me", 7, true), false);
  });

  it("unfollows one company of one person, never more", async () => {
    const { db, asked } = fakeDb({});
    assert.equal(await setFollowing(db, "me", 7, false), true);
    assert.deepEqual(asked, [["from", "followed_companies"], ["delete"], ["eq", "user_id", "me"], ["eq", "company_id", 7]]);
    assert.equal(await setFollowing(fakeDb({ error: { code: "23505" } }).db, "me", 7, false), false);
  });
});
