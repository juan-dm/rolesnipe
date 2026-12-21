/**
 * City names in other languages. A visitor can type "München" or "Wien", and a
 * company's feed can write "Köln": all of them mean the city we show as Munich,
 * Vienna and Cologne. Keys and values are URL slugs (see slugify in jobs.ts:
 * lowercase, accents removed, "ü" becomes "u"). No imports: used by the lists,
 * the search parser and the homepage map, tested in tests/public/cities.test.ts.
 */

/** Other spelling (slug) → the slug we use. */
export const CITY_ALIASES: Record<string, string> = {
  munchen: "munich",
  muenchen: "munich",
  munich: "munich",
  munique: "munich",
  koln: "cologne",
  koeln: "cologne",
  cologne: "cologne",
  colonia: "cologne",
  wien: "vienna",
  vienne: "vienna",
  viena: "vienna",
  zuerich: "zurich",
  nurnberg: "nuremberg",
  nuernberg: "nuremberg",
  nuremberg: "nuremberg",
  nuremberga: "nuremberg",
  duesseldorf: "dusseldorf",
  "frankfurt-am-main": "frankfurt",
  "frankfurt-main": "frankfurt",
  francfort: "frankfurt",
  "den-haag": "the-hague",
  "s-gravenhage": "the-hague",
  "la-haye": "the-hague",
  "la-haya": "the-hague",
  londres: "london",
  londra: "london",
  parijs: "paris",
  parigi: "paris",
  bruxelles: "brussels",
  brussel: "brussels",
  bruselas: "brussels",
  sevilla: "seville",
  barcelone: "barcelona",
  praha: "prague",
  warszawa: "warsaw",
  varsovie: "warsaw",
  edimbourg: "edinburgh",
  edimburgo: "edinburgh",
  "valencia-spain": "valencia",
  lisboa: "lisbon",
};

/** How a city is written on the site when its spelling differs from a plain capitalised slug. */
export const CITY_NAMES: Record<string, string> = {
  munich: "Munich",
  cologne: "Cologne",
  vienna: "Vienna",
  zurich: "Zurich",
  nuremberg: "Nuremberg",
  dusseldorf: "Dusseldorf",
  frankfurt: "Frankfurt",
  "the-hague": "The Hague",
  london: "London",
  paris: "Paris",
  brussels: "Brussels",
  seville: "Seville",
  barcelona: "Barcelona",
  prague: "Prague",
  warsaw: "Warsaw",
  edinburgh: "Edinburgh",
  lisbon: "Lisbon",
};

/** The slug we use for a city slug: "munchen" → "munich"; anything unknown stays as it is. */
export function canonicalCitySlug(slug: string): string {
  return CITY_ALIASES[slug] ?? slug;
}

/** Old address slugs that now live under another slug (for permanent redirects). */
export function retiredCitySlugs(): [from: string, to: string][] {
  return Object.entries(CITY_ALIASES).filter(([from, to]) => from !== to);
}
