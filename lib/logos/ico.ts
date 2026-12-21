/**
 * Reads a .ico file and returns its biggest picture as RGBA pixels or PNG bytes.
 * An .ico is a small folder of pictures; each entry is either a whole PNG file or
 * a BMP without its file header. sharp cannot read .ico, so this does the
 * unpacking: PNG entries are returned as they are, 32-bit and 24-bit BMP entries
 * are decoded to raw pixels. Palette (8-bit or less) entries are skipped.
 * Plain function, no network: tested in tests/logos/ico.test.ts.
 */

export type IcoImage = { kind: "png"; data: Buffer; size: number } | { kind: "raw"; pixels: Buffer; width: number; height: number; size: number };

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

export function biggestIcoImage(buf: Buffer): IcoImage | null {
  if (buf.length < 22 || buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) return null;
  const count = buf.readUInt16LE(4);
  const entries: { width: number; offset: number; length: number }[] = [];
  for (let i = 0; i < count; i++) {
    const at = 6 + i * 16;
    if (at + 16 > buf.length) break;
    entries.push({ width: buf[at] || 256, offset: buf.readUInt32LE(at + 12), length: buf.readUInt32LE(at + 8) });
  }
  // Biggest first; fall back to smaller ones if the biggest cannot be decoded.
  for (const entry of entries.sort((a, b) => b.width - a.width)) {
    const data = buf.subarray(entry.offset, entry.offset + entry.length);
    if (data.length < 40) continue;
    if (data.subarray(0, 4).equals(PNG_SIGNATURE)) return { kind: "png", data, size: entry.width };
    const decoded = decodeBmpEntry(data);
    if (decoded) return { kind: "raw", ...decoded, size: decoded.width };
  }
  return null;
}

function decodeBmpEntry(data: Buffer): { pixels: Buffer; width: number; height: number } | null {
  const headerSize = data.readUInt32LE(0);
  const width = data.readInt32LE(4);
  const height = Math.abs(data.readInt32LE(8)) / 2; // the height counts the picture and its mask
  const bits = data.readUInt16LE(14);
  const compression = data.readUInt32LE(16);
  if (headerSize < 40 || width <= 0 || width > 512 || height <= 0 || height > 512 || (compression !== 0 && compression !== 3)) return null;
  if (bits !== 32 && bits !== 24) return null;
  const bytes = bits / 8;
  const rowSize = Math.ceil((width * bits) / 32) * 4;
  const pixelStart = headerSize;
  const maskRow = Math.ceil(width / 32) * 4;
  const maskStart = pixelStart + rowSize * height;
  if (data.length < pixelStart + rowSize * height) return null;
  const hasMask = data.length >= maskStart + maskRow * height;
  const out = Buffer.alloc(width * height * 4);
  let anyAlpha = false;
  for (let y = 0; y < height; y++) {
    const srcRow = pixelStart + (height - 1 - y) * rowSize; // BMP rows are stored bottom to top
    for (let x = 0; x < width; x++) {
      const s = srcRow + x * bytes;
      const d = (y * width + x) * 4;
      out[d] = data[s + 2];
      out[d + 1] = data[s + 1];
      out[d + 2] = data[s];
      out[d + 3] = bits === 32 ? data[s + 3] : 255;
      if (bits === 32 && data[s + 3] !== 0) anyAlpha = true;
    }
  }
  // 24-bit pictures, and 32-bit ones with an all-zero alpha channel, take transparency from the AND mask.
  if ((bits === 24 || !anyAlpha) && hasMask) {
    for (let y = 0; y < height; y++) {
      const maskRowStart = maskStart + (height - 1 - y) * maskRow;
      for (let x = 0; x < width; x++) {
        const hidden = (data[maskRowStart + (x >> 3)] >> (7 - (x & 7))) & 1;
        out[(y * width + x) * 4 + 3] = hidden ? 0 : 255;
      }
    }
  } else if (bits === 32 && !anyAlpha) {
    for (let i = 3; i < out.length; i += 4) out[i] = 255;
  }
  return { pixels: out, width, height };
}
