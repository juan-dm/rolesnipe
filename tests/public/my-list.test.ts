// Tests for lib/public/my-list.ts. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_PROFILE } from "../../lib/account/profile";
import { canCheck, emptyMemory, hiddenJobs, hiddenText, readMemory, SEEN_LIMIT, withSeen, type ListJob, type MyListMemory } from "../../lib/public/my-list";

const job = (id: number, changes: Partial<ListJob> = {}): ListJob => ({
  id, grad_year_min: null, grad_year_max: null, languages_required: [], countries: ["DE"], visa_sponsorship: "not_stated", role_family: "swe", ...changes,
});
const profile = { ...EMPTY_PROFILE, grad_year: 2028, languages: ["en", "es"] };
const yes = job(1, { languages_required: ["en"] });
const silent = job(2);
const german = job(3, { languages_required: ["de"] });
const jobs = [yes, silent, german];
const memory = (changes: Partial<MyListMemory>): MyListMemory => ({ ...emptyMemory("me"), ...changes });
const left = (changes: Partial<MyListMemory>, since = 100) => [...hiddenJobs(jobs, memory(changes), profile, since)];

describe("which jobs a list leaves out", () => {
  test("nothing, until a switch is on", () => {
    assert.deepEqual(left({ seen: [[1, 5]] }), []);
  });
  test("can apply: hides what the profile rules out, and keeps jobs that don't say", () => {
    assert.deepEqual(left({ canApply: true }), [[3, "no"]]);
  });
  test("a job that doesn't say is never a yes: it goes when the person hides those", () => {
    assert.deepEqual(left({ canApply: true, statedOnly: true }), [[2, "unclear"], [3, "no"]]);
  });
  test("a country outside the profile counts as can't apply, as on the card", () => {
    assert.deepEqual([...hiddenJobs([yes], memory({ canApply: true }), { ...profile, countries: ["FR"] }, 100)], [[1, "no"]]);
  });
  test("without a profile, can apply hides nothing", () => {
    assert.deepEqual([...hiddenJobs(jobs, memory({ canApply: true, statedOnly: true }), null, 100)], []);
  });
  test("each switch works by itself", () => {
    assert.deepEqual(left({ hideSeen: true, seen: [[1, 5]] }), [[1, "seen"]]);
    assert.deepEqual(left({ hideSeen: true, canApply: true, seen: [[1, 5], [3, 6]] }), [[1, "seen"], [3, "seen"]]);
  });
  test("a job opened from this list stays until the next one", () => {
    assert.deepEqual(left({ hideSeen: true, seen: [[1, 100]] }, 100), []);
    assert.deepEqual(left({ hideSeen: true, seen: [[1, 100]] }, 101), [[1, "seen"]]);
  });
});

describe("what the browser remembers", () => {
  test("it survives being stored", () => {
    const kept = withSeen(memory({ canApply: true, statedOnly: true, hideSeen: true }), 7, 50);
    assert.deepEqual(readMemory(JSON.stringify(kept), "me"), kept);
  });
  test("another person on the same computer gets nothing of it", () => {
    assert.deepEqual(readMemory(JSON.stringify(memory({ hideSeen: true, seen: [[7, 50]] })), "somebody else"), emptyMemory("somebody else"));
  });
  test("damaged text counts as nothing stored", () => {
    for (const text of [null, "", "{", "null", "[]", '{"user":"me"}']) assert.deepEqual(readMemory(text, "me"), emptyMemory("me"));
    assert.deepEqual(readMemory('{"user":"me","seen":[[1,2],"x",[null,3]]}', "me").seen, [[1, 2]]);
  });
  test("opening a job again only moves it, and the oldest are forgotten", () => {
    let kept = memory({});
    for (let id = 1; id <= SEEN_LIMIT + 1; id++) kept = withSeen(kept, id, id);
    assert.equal(kept.seen.length, SEEN_LIMIT);
    assert.equal(kept.seen[0][0], 2);
    assert.deepEqual(withSeen(kept, 2, 5000).seen.at(-1), [2, 5000]);
    assert.equal(withSeen(kept, 2, 5000).seen.length, SEEN_LIMIT);
  });
});

test("the line above the list says what is hidden and why", () => {
  assert.equal(hiddenText(new Map()), "");
  assert.equal(hiddenText(new Map([[1, "seen"], [2, "no"], [3, "no"]])), "Hidden here: 1 you’ve seen, 2 you can’t apply to.");
  assert.equal(hiddenText(new Map([[1, "unclear"]])), "Hidden here: 1 with no clear answer.");
});

test("a profile with only role families can't rule anything out", () => {
  assert.equal(canCheck(EMPTY_PROFILE), false);
  assert.equal(canCheck({ ...EMPTY_PROFILE, role_families: ["swe"] }), false);
  assert.equal(canCheck({ ...EMPTY_PROFILE, grad_year: 2028 }), true);
  assert.equal(canCheck({ ...EMPTY_PROFILE, languages: ["en"] }), true);
  assert.equal(canCheck({ ...EMPTY_PROFILE, countries: ["ES"] }), true);
});
