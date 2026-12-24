/**
 * Builds the address of a shareable list (/list). It is the inverse of
 * parseFilters in jobs.ts: filters → query string. A shared list is just an
 * address, so there is nothing stored and no user data in it
 * (tests/public/list-address.test.ts).
 */
import type { Filters } from "./jobs";

/** `skip`: groups the address already fixes some other way (/list's role and city are slugs in the same param names). */
export function filtersToQuery(filters: Filters, skip: { roles?: boolean; cities?: boolean } = {}): string {
  const params = new URLSearchParams();
  for (const level of filters.levels) params.append("level", level);
  if (filters.gradYear !== null) params.set("year", String(filters.gradYear));
  for (const code of filters.languages) params.append("lang", code);
  for (const mode of filters.modes) params.append("mode", mode);
  if (filters.needsVisa) params.set("visa", "1");
  if (!skip.roles && filters.group !== null) params.set("group", filters.group);
  if (!skip.roles) for (const role of filters.roles) params.append("role", role);
  for (const code of filters.countries) params.append("country", code);
  if (!skip.cities) for (const city of filters.cities) params.append("city", city);
  if (filters.closesInDays !== null) params.set("closes", String(filters.closesInDays));
  if (filters.sort !== "deadline") params.set("sort", filters.sort);
  return params.toString();
}

/** "/list?role=data&city=london&year=2027" (role and city are optional). */
export function listAddress(filters: Filters, where: { role?: string; city?: string } = {}): string {
  const params = new URLSearchParams();
  if (where.role) params.set("role", where.role);
  if (where.city) params.set("city", where.city);
  const filterPart = filtersToQuery(filters, { roles: Boolean(where.role), cities: Boolean(where.city) });
  const query = [params.toString(), filterPart].filter(Boolean).join("&");
  return query ? `/list?${query}` : "/list";
}
