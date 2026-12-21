// Tests for lib/account/board.ts. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { columnPosition, groupByStatus, moveFields, neighbourStatus } from "../../lib/account/board";

describe("neighbourStatus", () => {
  test("steps along the four columns", () => {
    assert.equal(neighbourStatus("saved", 1), "applied");
    assert.equal(neighbourStatus("offer", -1), "interview");
  });
  test("stays put at the edges", () => {
    assert.equal(neighbourStatus("saved", -1), "saved");
    assert.equal(neighbourStatus("offer", 1), "offer");
  });
  test("rejected steps left into offer, not right", () => {
    assert.equal(neighbourStatus("rejected", -1), "offer");
    assert.equal(neighbourStatus("rejected", 1), "rejected");
  });
});

describe("columnPosition", () => {
  test("numbers the four columns", () => assert.equal(columnPosition("applied"), "2 of 4 columns"));
  test("rejected is outside them", () => assert.equal(columnPosition("rejected"), "below the board"));
});

describe("moveFields", () => {
  const today = "2026-12-21";
  test("no change, no write", () => assert.equal(moveFields({ status: "saved", applied_on: null }, "saved", today), null));
  test("moving to applied sets an empty date to today", () => {
    assert.deepEqual(moveFields({ status: "saved", applied_on: null }, "applied", today), { status: "applied", applied_on: today });
  });
  test("moving to applied keeps a date already there", () => {
    assert.deepEqual(moveFields({ status: "saved", applied_on: "2026-12-01" }, "applied", today), { status: "applied" });
  });
  test("other columns only change the status", () => {
    assert.deepEqual(moveFields({ status: "applied", applied_on: null }, "interview", today), { status: "interview" });
    assert.deepEqual(moveFields({ status: "offer", applied_on: null }, "rejected", today), { status: "rejected" });
  });
});

describe("groupByStatus", () => {
  test("keeps the incoming order inside each column", () => {
    const rows = [
      { id: 1, status: "applied" as const },
      { id: 2, status: "saved" as const },
      { id: 3, status: "applied" as const },
    ];
    const groups = groupByStatus(rows);
    assert.deepEqual(groups.applied.map((row) => row.id), [1, 3]);
    assert.deepEqual(groups.saved.map((row) => row.id), [2]);
    assert.deepEqual(groups.offer, []);
  });
});
