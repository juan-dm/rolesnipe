/**
 * Builds the address of a shareable list (/list). It is the inverse of
 * parseFilters in jobs.ts: filters → query string. A shared list is just an
 * address, so there is nothing stored and no user data in it
 * (tests/public/list-address.test.ts).
 */
import type { Filters } from "./jobs";

export function filtersToQuery(filters: Filters): string {
  const params = new URLSearchParams();
  for (const level of filters.levels) params.append("level", level);
  if (filters.gradYear !== null) params.set("year", String(filters.gradYear));
  for (const code of filters.languages) params.append("lang", code);
  for (const mode of filters.modes) params.append("mode", mode);
  if (filters.needsVisa) params.set("visa", "1");
  if (filters.sort !== "deadline") params.set("sort", filters.sort);
  return params.toString();
}

/** "/list?role=data&city=london&year=2027" (role and city are optional). */
export function listAddress(filters: Filters, where: { role?: string; city?: string } = {}): string {
  const params = new URLSearchParams();
  if (where.role) params.set("role", where.role);
  if (where.city) params.set("city", where.city);
  const filterPart = filtersToQuery(filters);
  const query = [params.toString(), filterPart].filter(Boolean).join("&");
  return query ? `/list?${query}` : "/list";
}
