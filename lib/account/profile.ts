/**
 * The profile row and the plain functions that turn it into filters. No
 * database and no React in here, so they can be tested on their own
 * (tests/account/profile.test.ts). The columns and allowed values match the
 * `profiles` table (supabase/migrations/20261219200000_create_user_tables.sql).
 */
import { ROLES } from "../public/jobs";

export type Profile = {
  grad_year: number | null;
  languages: string[];
  countries: string[];
  role_families: string[];
};

export const EMPTY_PROFILE: Profile = { grad_year: null, languages: [], countries: [], role_families: [] };

export const PROFILE_COUNTRIES = [
  { code: "GB", name: "United Kingdom" },
  { code: "ES", name: "Spain" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "NL", name: "Netherlands" },
] as const;

/** The graduation years offered in the profile form (the table allows 2020–2040). */
export const GRAD_YEARS = [2026, 2027, 2028, 2029, 2030, 2031, 2032];

/** Filter part of an address from a profile: "year=2027&lang=en&lang=de" (empty if nothing set). */
export function profileFilterQuery(profile: Profile): string {
  const params = new URLSearchParams();
  if (profile.grad_year !== null) params.set("year", String(profile.grad_year));
  for (const code of profile.languages) params.append("lang", code);
  return params.toString();
}

/** The role page slug when the profile picks exactly one role family, else null. */
export function profileRoleSlug(profile: Profile): string | null {
  if (profile.role_families.length !== 1) return null;
  return ROLES.find((role) => role.family === profile.role_families[0])?.slug ?? null;
}

/** The /list address for a profile ("Use my profile"). */
export function profileListAddress(profile: Profile): string {
  const params = new URLSearchParams(profileFilterQuery(profile));
  const role = profileRoleSlug(profile);
  if (role) params.set("role", role);
  const query = params.toString();
  return query ? `/list?${query}` : "/list";
}
