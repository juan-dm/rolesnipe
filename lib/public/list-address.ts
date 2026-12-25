/**
 * Builds public addresses for job lists. filtersToQuery is the inverse of
 * parseFilters in jobs.ts: filters → query string. A shared list is just an
 * address, so nothing is stored. It carries the filters: after "Use my profile"
 * those are the person's graduation year and languages, as /privacy says
 * (tests/public/list-address.test.ts).
 */
import { parseFilters, type Filters } from "./jobs";

/** Only /search offers groups. A role or city fixed by the page isn't a second filter. */
export function parseListFilters(raw: Record<string, string | string[] | undefined>, hide: ("role" | "city")[]): Filters {
  return parseFilters({
    ...raw,
    group: undefined,
    role: hide.includes("role") ? undefined : raw.role,
    city: hide.includes("city") ? undefined : raw.city,
  });
}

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

/** Only /list stores the fixed role and city in the query. Other lists keep their own path. */
export function jobsAddress(path: string, filters: Filters, hidden?: { role?: string; city?: string }): string {
  if (path === "/list") return listAddress(filters, hidden);
  const query = filtersToQuery(filters);
  return query ? `${path}?${query}` : path;
}

/** Share only the search the page shows, without the open job or unrelated address fields. */
export function searchListAddress(
  { q, addressFilters }: { q: string; addressFilters: Filters },
  sort: string,
  position: { page: number; limit: number | null },
): string {
  const params = new URLSearchParams(filtersToQuery(addressFilters));
  if (q) params.set("q", q);
  // With typed words, an explicit deadline sort is different from best match.
  if (sort) params.set("sort", sort);
  if (position.page > 1) params.set("page", String(position.page));
  if (position.limit) params.set("limit", String(position.limit));
  // A job-only link shows all groups. Dropping the job would open /search on tech.
  if (!params.size) params.set("sort", "deadline");
  return `/search?${params}`;
}
