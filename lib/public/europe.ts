/**
 * Puts the cities from the jobs onto the homepage map. Plain functions, no
 * React: tested in tests/public/europe.test.ts. The picture itself (outlines
 * and x/y per city) is generated into europe-map.ts by scripts/make-europe-map.ts.
 */
import { EUROPE_MAP } from "./europe-map";
import type { CityCount } from "./jobs";

/** Local spellings that mean a city on the map ("München" is Munich). Keys are slugs. */
const ALIASES: Record<string, string> = {
  munchen: "munich",
  koln: "cologne",
  "den-haag": "the-hague",
  "s-gravenhage": "the-hague",
  "la-haye": "the-hague",
  sevilla: "seville",
  "valencia-spain": "valencia",
  londres: "london",
};

export type MapCity = { slug: string; name: string; count: number; x: number; y: number };

/**
 * The cities that have a place on the map, most jobs first. Cities the map
 * doesn't know are skipped; two spellings of one city (Munich, München) are
 * added together. `slug` is the map's slug, `name` the map's spelling.
 */
export function mapCities(cities: CityCount[], places: Record<string, { name: string; x: number; y: number }> = EUROPE_MAP.cities): MapCity[] {
  const merged = new Map<string, MapCity>();
  for (const city of cities) {
    const key = ALIASES[city.slug] ?? city.slug;
    const place = places[key];
    if (!place) continue;
    const found = merged.get(key);
    if (found) found.count += city.count;
    else merged.set(key, { slug: key, name: place.name, count: city.count, x: place.x, y: place.y });
  }
  return [...merged.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
