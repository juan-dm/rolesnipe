import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { biggestIcoImage } from "../../lib/logos/ico";

/** An .ico holding one entry: header (6 bytes) + directory entry (16) + data. */
function ico(width: number, data: Buffer): Buffer {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(1, 4);
  head[6] = width;
  head[7] = width;
  head.writeUInt32LE(data.length, 14);
  head.writeUInt32LE(22, 18);
  return Buffer.concat([head, data]);
}

/** A 2x2, 32-bit BMP entry (BGRA, bottom row first) plus its 1-bit mask. */
function bmp2x2(): Buffer {
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeInt32LE(2, 4);
  header.writeInt32LE(4, 8); // picture + mask
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  const px = Buffer.from([0, 0, 255, 255, 0, 255, 0, 255, /* row 2 */ 255, 0, 0, 255, 255, 255, 255, 255]);
  return Buffer.concat([header, px, Buffer.alloc(8)]);
}

describe("biggestIcoImage", () => {
  it("rejects data that is not an .ico", () => {
    assert.equal(biggestIcoImage(Buffer.from("hello world, not an icon at all")), null);
  });

  it("returns a PNG entry as it is", () => {
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(60)]);
    const out = biggestIcoImage(ico(48, png));
    assert.equal(out?.kind, "png");
    assert.equal(out?.size, 48);
  });

  it("decodes a 32-bit BMP entry to RGBA, top row first", () => {
    const out = biggestIcoImage(ico(2, bmp2x2()));
    assert.equal(out?.kind, "raw");
    if (out?.kind !== "raw") return;
    assert.equal(out.width, 2);
    // Top row in the file's last row: blue then white. Bottom row: red then green.
    assert.deepEqual([...out.pixels.subarray(0, 4)], [0, 0, 255, 255]);
    assert.deepEqual([...out.pixels.subarray(8, 12)], [255, 0, 0, 255]);
  });

  it("skips palette entries", () => {
    const bad = bmp2x2();
    bad.writeUInt16LE(8, 14);
    assert.equal(biggestIcoImage(ico(2, bad)), null);
  });
});
