// A small map of the five countries with a dot per city that has jobs. The
// whole picture and every count are server-rendered text and SVG; MapTour (the
// only client part) just moves the crosshair between the biggest cities. The
// list under the map is the accessible, no-JavaScript version: every city, its
// count and a link to search it. The dots are a mouse shortcut to the same links.
import Link from "next/link";
import { MapTour } from "./MapTour";
import { formatCount } from "../../lib/public/home";
import { mapCities } from "../../lib/public/europe";
import { EUROPE_MAP } from "../../lib/public/europe-map";
import { citiesOf, type PublicJob } from "../../lib/public/jobs";

const TOUR_STOPS = 6;
const LABELLED = 4;

export function EuropeMap({ jobs }: { jobs: PublicJob[] }) {
  const cities = mapCities(citiesOf(jobs));
  if (cities.length === 0) return null;
  const first = cities[0];
  const biggest = first.count;
  const search = (name: string) => `/search?q=${encodeURIComponent(name)}`;
  const radius = (count: number) => 3 + Math.sqrt(count / biggest) * 5;

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${EUROPE_MAP.width} ${EUROPE_MAP.height}`} role="img" aria-label="Map of the UK, Spain, Germany, France and the Netherlands with a dot for each city that has open roles" className="mx-auto block h-auto w-full max-w-[26rem]">
        {/* Dashed orbit, a nod to the regatta course in the design reference. */}
        <ellipse cx={EUROPE_MAP.width / 2} cy={EUROPE_MAP.height / 2} rx={EUROPE_MAP.width / 2 - 4} ry={EUROPE_MAP.height / 2 - 4} fill="none" stroke="var(--muted)" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 7" />
        <clipPath id="map-orbit">
          <ellipse cx={EUROPE_MAP.width / 2} cy={EUROPE_MAP.height / 2} rx={EUROPE_MAP.width / 2 - 4} ry={EUROPE_MAP.height / 2 - 4} />
        </clipPath>
        {/* Neighbours are cut at the orbit so the map has no hard edge. */}
        <path d={EUROPE_MAP.neighbours} fill="var(--rule)" fillOpacity="0.55" clipPath="url(#map-orbit)" />
        {EUROPE_MAP.highlighted.map((country) => (
          <path key={country.id} d={country.d} fill="var(--sage)" stroke="var(--foreground)" strokeOpacity="0.4" strokeWidth="0.8" strokeLinejoin="round" />
        ))}
        {cities.map((city, index) => (
          // Decorative duplicate of the list's links: out of the tab order so keyboard users don't hit 30 tiny targets.
          <a key={city.slug} href={search(city.name)} tabIndex={-1} aria-hidden="true">
            <circle cx={city.x} cy={city.y} r={radius(city.count)} fill="var(--accent)" fillOpacity="0.85" stroke="var(--surface)" strokeWidth="1.2" />
            {index < LABELLED && (
              <text x={city.x + radius(city.count) + 4} y={city.y + 5} fontSize="15" fontWeight="600" fill="var(--foreground)" stroke="var(--sage)" strokeWidth="3" paintOrder="stroke">
                {city.name}
              </text>
            )}
          </a>
        ))}
        <g data-crosshair transform={`translate(${first.x} ${first.y})`} fill="none" stroke="var(--foreground)" strokeWidth="1.6" strokeLinecap="round">
          <circle r="15" />
          <circle data-ring r="23" strokeWidth="1" strokeDasharray="2 5" strokeOpacity="0.8" />
          <path d="M0-30V-9M0 9V30M-30 0H-9M9 0H30" />
          <circle r="2.4" fill="var(--foreground)" stroke="none" />
        </g>
      </svg>
      <p aria-hidden="true" className="mt-3 text-center text-sm text-muted">
        <span className="display text-foreground text-xl" data-map-name>{first.name}</span>{" "}
        <span className="numeral text-xl text-foreground" data-map-count>{formatCount(first.count)}</span> open roles
      </p>
      <MapTour stops={cities.slice(0, TOUR_STOPS)} />
      <figcaption className="sr-only">Open early-career roles by city</figcaption>
      <ul className="mt-4 flex flex-wrap justify-center gap-x-1 gap-y-0 text-sm">
        {cities.map((city) => (
          <li key={city.slug}>
            <Link href={search(city.name)} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-muted underline decoration-rule hover:text-foreground hover:decoration-foreground">
              {city.name} <span className="font-semibold text-foreground tabular-nums">{formatCount(city.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </figure>
  );
}
