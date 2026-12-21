/**
 * Small pure helpers for the homepage sections under the hero (role
 * cards). No React or database: tested in tests/public/home-sections.test.ts.
 */
import { citiesOf, earlyCareer, ROLES, type CityCount, type PublicJob, type Role } from "./jobs";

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
