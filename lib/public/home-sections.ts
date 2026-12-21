/**
 * Small pure helpers for the homepage sections under the hero (map dots, role
 * cards). No React or database: tested in tests/public/home-sections.test.ts.
 */
import { citiesOf, earlyCareer, ROLES, type CityCount, type PublicJob, type Role } from "./jobs";

/**
 * Map dot radius (in map units) from a city's job count: area follows the count,
 * and the smallest dot stays big enough to see on a phone (the map is drawn
 * about 0.6x there, so 8 units is still ~5px).
 */
export function dotRadius(count: number, biggest: number): number {
  const share = biggest > 0 ? Math.min(1, Math.max(0, count / biggest)) : 0;
  return 8 + Math.sqrt(share) * 8;
}

/** Which side of the crosshair the floating label goes: left when the city is in the right half, so it never leaves the map. */
export function pillSide(x: number, width: number): "left" | "right" {
  return x / width > 0.5 ? "left" : "right";
}

export type RoleCard = { role: Role; count: number; share: number; cities: CityCount[] };

/** One card per role: early-career jobs, their share of all six roles, and the top cities. */
export function roleCards(jobs: PublicJob[], cityLimit = 4): RoleCard[] {
  const early = earlyCareer(jobs);
  const rows = ROLES.map((role) => {
    const ofRole = early.filter((job) => job.role_family === role.family);
    return { role, count: ofRole.length, cities: citiesOf(ofRole).slice(0, cityLimit) };
  });
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return rows.map((row) => ({ ...row, share: total > 0 ? row.count / total : 0 }));
}

/** "Software engineering" → ["Software ", "engineering"]: the last word is set in the serif italic. */
export function splitLastWord(label: string): [string, string] {
  const at = label.lastIndexOf(" ");
  return at === -1 ? ["", label] : [label.slice(0, at + 1), label.slice(at + 1)];
}
