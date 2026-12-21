import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isMostlyWhite } from "../../lib/logos/light";

const px = (...p: number[][]) => Buffer.from(p.flat());

describe("isMostlyWhite", () => {
  it("is true for a white logo on transparency", () => {
    assert.equal(isMostlyWhite(px([255, 255, 255, 255], [250, 250, 250, 255], [0, 0, 0, 0])), true);
  });
  it("is false for a dark or coloured logo", () => {
    assert.equal(isMostlyWhite(px([0, 0, 0, 255], [255, 255, 255, 255], [20, 20, 20, 255])), false);
  });
  it("is false for an empty picture", () => {
    assert.equal(isMostlyWhite(px([255, 255, 255, 0])), false);
  });
});
