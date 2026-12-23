// Tests for lib/account/pending-save.ts (the job that waits while you sign in). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readPendingSave, writePendingSave } from "../../lib/account/pending-save";

const job = { id: 12, title: "Data Intern", company_name: "Acme", company_slug: "acme", url: "https://example.com/12" };

describe("the job waiting for sign-in", () => {
  test("comes back as it was, with only the fields a save needs", () => {
    assert.deepEqual(readPendingSave(writePendingSave({ ...job, location: "Berlin" } as typeof job)), job);
  });
  test("nothing waiting, or text that isn't a job, gives null", () => {
    for (const text of [null, "", "not json", "null", "[]", "12", "{}"]) assert.equal(readPendingSave(text), null, String(text));
  });
  test("a job we couldn't save gives null", () => {
    for (const change of [{ id: "12" }, { id: 0 }, { id: 1.5 }, { title: "" }, { company_name: null }, { company_slug: undefined }, { url: "javascript:alert(1)" }])
      assert.equal(readPendingSave(JSON.stringify({ ...job, ...change })), null, JSON.stringify(change));
  });
});
