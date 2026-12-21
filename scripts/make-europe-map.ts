/**
 * Builds lib/public/europe-map.ts: the SVG outlines for the homepage map.
 * Run it by hand (`npx tsx scripts/make-europe-map.ts`); the result is committed,
 * so the site never needs these packages at build or run time.
 *
 * Data: `world-atlas` (Natural Earth, public domain) read from node_modules, no
 * network. `d3-geo` projects longitude/latitude onto a flat 480x560 picture.
 * Natural Earth has French Guiana, the Canaries and so on inside France and
 * Spain, so we keep only the polygons that sit in Europe.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { geoCentroid, geoConicConformal, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";

const WIDTH = 480;
const HEIGHT = 560;

// The five countries the site covers (Natural Earth names).
const COVERED: Record<string, string> = {
  "United Kingdom": "uk",
  Spain: "es",
  Germany: "de",
  France: "fr",
  Netherlands: "nl",
};

// Where the cities are: [longitude, latitude]. Cities the data has but this list lacks are skipped on the map.
const CITIES: Record<string, { name: string; at: [number, number] }> = {
  london: { name: "London", at: [-0.1276, 51.5072] },
  manchester: { name: "Manchester", at: [-2.2426, 53.4808] },
  edinburgh: { name: "Edinburgh", at: [-3.1883, 55.9533] },
  glasgow: { name: "Glasgow", at: [-4.2518, 55.8642] },
  birmingham: { name: "Birmingham", at: [-1.8904, 52.4862] },
  bristol: { name: "Bristol", at: [-2.5879, 51.4545] },
  cambridge: { name: "Cambridge", at: [0.1218, 52.2053] },
  leeds: { name: "Leeds", at: [-1.5491, 53.8008] },
  madrid: { name: "Madrid", at: [-3.7038, 40.4168] },
  barcelona: { name: "Barcelona", at: [2.1734, 41.3851] },
  valencia: { name: "Valencia", at: [-0.3763, 39.4699] },
  seville: { name: "Seville", at: [-5.9845, 37.3891] },
  malaga: { name: "Málaga", at: [-4.4214, 36.7213] },
  bilbao: { name: "Bilbao", at: [-2.935, 43.263] },
  berlin: { name: "Berlin", at: [13.405, 52.52] },
  munich: { name: "Munich", at: [11.582, 48.1351] },
  hamburg: { name: "Hamburg", at: [9.9937, 53.5511] },
  frankfurt: { name: "Frankfurt", at: [8.6821, 50.1109] },
  cologne: { name: "Cologne", at: [6.9603, 50.9375] },
  stuttgart: { name: "Stuttgart", at: [9.1829, 48.7758] },
  dusseldorf: { name: "Düsseldorf", at: [6.7735, 51.2277] },
  paris: { name: "Paris", at: [2.3522, 48.8566] },
  lyon: { name: "Lyon", at: [4.8357, 45.764] },
  toulouse: { name: "Toulouse", at: [1.4442, 43.6047] },
  marseille: { name: "Marseille", at: [5.3698, 43.2965] },
  amsterdam: { name: "Amsterdam", at: [4.9041, 52.3676] },
  rotterdam: { name: "Rotterdam", at: [4.4777, 51.9244] },
  eindhoven: { name: "Eindhoven", at: [5.4697, 51.4416] },
  utrecht: { name: "Utrecht", at: [5.1214, 52.0907] },
  "the-hague": { name: "The Hague", at: [4.3007, 52.0705] },
};

type Polygons = number[][][][]; // polygon → ring → [lon, lat]

const topology = JSON.parse(readFileSync(join(process.cwd(), "node_modules/world-atlas/countries-50m.json"), "utf8")) as Topology;
const countries = feature(topology, topology.objects.countries as never) as unknown as {
  features: { properties: { name: string }; geometry: { type: string; coordinates: unknown } }[];
};

function polygonsOf(geometry: { type: string; coordinates: unknown }): Polygons {
  return geometry.type === "Polygon" ? [geometry.coordinates as number[][][]] : (geometry.coordinates as Polygons);
}

function inEurope(polygon: number[][][]): boolean {
  const [lon, lat] = geoCentroid({ type: "Polygon", coordinates: polygon });
  return lon > -12 && lon < 32 && lat > 34 && lat < 66;
}

const european = countries.features
  .map((f) => ({ name: f.properties.name, polygons: polygonsOf(f.geometry).filter(inEurope) }))
  .filter((c) => c.polygons.length > 0);

const asGeo = (polygons: Polygons): GeoPermissibleObjects => ({ type: "MultiPolygon", coordinates: polygons });

// Fit the projection to the five countries so they fill the picture; neighbours are clipped at the edge.
const covered = european.filter((c) => c.name in COVERED);
const projection = geoConicConformal()
  .parallels([40, 56])
  .rotate([-8, 0])
  .fitExtent(
    [
      [6, 6],
      [WIDTH - 6, HEIGHT - 6],
    ],
    { type: "GeometryCollection", geometries: covered.map((c) => asGeo(c.polygons) as never) },
  )
  .clipExtent([
    [0, 0],
    [WIDTH, HEIGHT],
  ]);
const toPath = geoPath(projection).digits(1);

// Drop points closer than MIN_GAP pixels to the last kept one: the coastline is
// far finer than a 480px map can show, and this cuts the file to a third.
const MIN_GAP = 2.2;
function thin(d: string | null): string {
  if (!d) return "";
  const rings: string[] = [];
  for (const ring of d.split("M").filter(Boolean)) {
    const points = ring.replace("Z", "").split("L").map((pair) => pair.split(",").map(Number));
    const kept = [points[0]];
    for (const point of points.slice(1)) {
      const last = kept[kept.length - 1];
      if (Math.hypot(point[0] - last[0], point[1] - last[1]) >= MIN_GAP) kept.push(point);
    }
    if (kept.length >= 4) rings.push(`M${kept.map((point) => point.join(",")).join("L")}Z`);
  }
  return rings.join("");
}

const highlighted = covered.map((c) => ({ id: COVERED[c.name], name: c.name, d: thin(toPath(asGeo(c.polygons))) }));
const neighbours = european
  .filter((c) => !(c.name in COVERED))
  .map((c) => thin(toPath(asGeo(c.polygons))))
  .filter(Boolean)
  .join("");

const cities: Record<string, { name: string; x: number; y: number }> = {};
for (const [slug, city] of Object.entries(CITIES)) {
  const point = projection(city.at);
  if (point) cities[slug] = { name: city.name, x: Math.round(point[0] * 10) / 10, y: Math.round(point[1] * 10) / 10 };
}

const out = `// GENERATED by scripts/make-europe-map.ts: do not edit by hand.
// Outlines from Natural Earth (public domain) via the world-atlas package.
export const EUROPE_MAP = ${JSON.stringify({ width: WIDTH, height: HEIGHT, highlighted, neighbours, cities }, null, 1)} as const;
`;
writeFileSync(join(process.cwd(), "lib/public/europe-map.ts"), out);
console.log(`wrote lib/public/europe-map.ts (${(out.length / 1024).toFixed(1)} KB), ${Object.keys(cities).length} cities`);
