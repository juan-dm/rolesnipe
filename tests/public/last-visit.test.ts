import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { countNew, firstSeenTimes, nextVisits, readVisits, sinceText, VISIT_GAP_MS, type Visits } from "../../lib/public/last-visit";

const HOUR = 60 * 60 * 1000;
const at = (...parts: [number, number, number, number?, number?]) => new Date(...parts).getTime();

describe("visits", () => {
  const monday = at(2026, 11, 21, 10);

  test("a first visit has nothing before it", () => {
    assert.deepEqual(nextVisits(null, monday, monday - HOUR), { before: null, now: { at: monday, upTo: monday - HOUR } });
  });

  test("opening more pages stays in the same visit, so the message doesn't vanish", () => {
    const first: Visits = { before: { at: 1, upTo: 1 }, now: { at: monday, upTo: 500 } };
    const later = nextVisits(first, monday + HOUR, 700);
    assert.deepEqual(later, { before: { at: 1, upTo: 1 }, now: { at: monday + HOUR, upTo: 700 } });
    // Running twice on one page changes nothing.
    assert.deepEqual(nextVisits(later, monday + HOUR, 700), later);
  });

  test("a page kept from a little earlier doesn't take the newest job back", () => {
    const visits: Visits = { before: null, now: { at: monday, upTo: 700 } };
    assert.equal(nextVisits(visits, monday + 1, 500).now.upTo, 700);
  });

  test("after the gap the last visit becomes the one to compare with", () => {
    const visits: Visits = { before: { at: 1, upTo: 1 }, now: { at: monday, upTo: 700 } };
    assert.deepEqual(nextVisits(visits, monday + VISIT_GAP_MS - 1, 900).before, { at: 1, upTo: 1 });
    assert.deepEqual(nextVisits(visits, monday + VISIT_GAP_MS, 900), { before: { at: monday, upTo: 700 }, now: { at: monday + VISIT_GAP_MS, upTo: 900 } });
  });

  test("an old page from a tab left open doesn't move the date without the jobs", () => {
    const visits: Visits = { before: { at: 1, upTo: 1 }, now: { at: monday, upTo: 700 } };
    const old = nextVisits(visits, monday + 72 * HOUR, 700);
    assert.deepEqual(old, { before: { at: monday, upTo: 700 }, now: { at: monday, upTo: 700 } });
    // Jobs 701 to 900 appeared since Monday, so the next fresh page must say Monday.
    assert.deepEqual(nextVisits(old, monday + 96 * HOUR, 900).before, { at: monday, upTo: 700 });
  });

  test("a device clock that went back starts again", () => {
    const visits: Visits = { before: { at: 1, upTo: 1 }, now: { at: monday, upTo: 700 } };
    assert.equal(nextVisits(visits, monday - HOUR, 900).before, null);
  });
});

test("reads back what was stored, and nothing else", () => {
  const visits: Visits = { before: { at: 1, upTo: 2 }, now: { at: 3, upTo: 4 } };
  assert.deepEqual(readVisits(JSON.stringify(visits)), visits);
  assert.deepEqual(readVisits(JSON.stringify({ ...visits, before: null })), { ...visits, before: null });
  for (const text of [null, "", "nonsense", "null", "3", "{}", '{"now":{"at":"x","upTo":1},"before":null}', '{"now":{"at":1,"upTo":1}}', '{"now":{"at":1,"upTo":1},"before":{"at":1}}']) {
    assert.equal(readVisits(text), null, String(text));
  }
});

test("counts from the newest job seen, so one that was late to appear still counts", () => {
  // Seen up to 10:00, visited at 10:30. A job found at 10:10 only showed at 11:00.
  const visit = { at: at(2026, 11, 21, 10, 30), upTo: at(2026, 11, 21, 10) };
  assert.equal(countNew([at(2026, 11, 20), visit.upTo, at(2026, 11, 21, 10, 10), at(2026, 11, 22)], visit), 2);
  assert.equal(countNew([], visit), 0);
});

test("the list gives the count, the whole site gives the newest job", () => {
  const [old, recent] = [{ first_seen_at: "2026-12-16T20:00:00+00:00" }, { first_seen_at: "2026-12-23T08:30:00.5+00:00" }];
  assert.deepEqual(firstSeenTimes([old], [recent, old]), { firstSeen: [Date.UTC(2026, 11, 16, 20)], upTo: Date.UTC(2026, 11, 23, 8, 30, 0, 500) });
  assert.deepEqual(firstSeenTimes([], []), { firstSeen: [], upTo: 0 });
});

test("says when in words, by the visitor's own calendar", () => {
  const now = at(2026, 11, 24, 9);
  assert.equal(sinceText(at(2026, 11, 24, 1), now), "earlier today");
  assert.equal(sinceText(at(2026, 11, 23, 23, 59), now), "yesterday");
  assert.equal(sinceText(at(2026, 11, 22, 23), now), "Tuesday");
  assert.equal(sinceText(at(2026, 11, 18), now), "Friday");
  assert.equal(sinceText(at(2026, 11, 17), now), "17 Dec");
  assert.equal(sinceText(at(2026, 11, 30), at(2027, 0, 2)), "Wednesday");
  assert.equal(sinceText(at(2026, 11, 3), at(2027, 0, 2)), "3 Dec 2026");
  // The night the clocks change is one day, not two.
  assert.equal(sinceText(at(2027, 2, 27, 12), at(2027, 2, 28, 12)), "yesterday");
});
