/**
 * Spots a logo that is white (or nearly) on a transparent background: it would
 * vanish on our white tile, so it is saved on a dark tile instead.
 * Plain function, no network: tested in tests/logos/light.test.ts.
 */

/** True if most of the visible pixels are very light. `rgba` is raw 4-channel pixel data. */
export function isMostlyWhite(rgba: Buffer): boolean {
  let visible = 0;
  let light = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    visible++;
    if (0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2] > 225) light++;
  }
  return visible > 0 && light / visible > 0.8;
}
