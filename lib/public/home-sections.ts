/**
 * Small pure helpers for the homepage sections under the hero (role
 * cards). No React or database: tested in tests/public/home-sections.test.ts.
 */
import { citiesOf, earlyCareer, isTechRole, ROLES, type CityCount, type PublicJob, type Role } from "./jobs";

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

/** The home page's version: the tech roles as cards, with shares of the tech roles only, and growth and sales apart. */
export function techFirstCards(jobs: PublicJob[], cityLimit = 4): { tech: RoleCard[]; growth: RoleCard[] } {
  const cards = roleCards(jobs, cityLimit);
  const isTech = (card: RoleCard) => isTechRole({ role_family: card.role.family });
  const tech = cards.filter(isTech);
  const total = tech.reduce((sum, card) => sum + card.count, 0);
  return {
    tech: tech.map((card) => ({ ...card, share: total > 0 ? card.count / total : 0 })),
    growth: cards.filter((card) => !isTech(card)),
  };
}

/** "Software engineering" → ["Software ", "engineering"]: the last word is set in the serif italic. */
export function splitLastWord(label: string): [string, string] {
  const at = label.lastIndexOf(" ");
  return at === -1 ? ["", label] : [label.slice(0, at + 1), label.slice(at + 1)];
}
