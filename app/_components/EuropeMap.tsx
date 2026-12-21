// A map of the five countries with a dot per city that has jobs, sized by how
// many. The whole picture and every count are server-rendered text and SVG;
// MapTour (the only client part) moves the crosshair and its floating label
// between the biggest cities. The chip list under the map is the accessible,
// no-JavaScript version: every city, its count and a link to search it. The
// dots and the floating label are decoration for the same facts.
import Link from "next/link";
import { MapTour } from "./MapTour";
import { formatCount } from "../../lib/public/home";
import { dotRadius, pillSide } from "../../lib/public/home-sections";
import { mapCities } from "../../lib/public/europe";
import { EUROPE_MAP } from "../../lib/public/europe-map";
import { citiesOf, type PublicJob } from "../../lib/public/jobs";

const TOUR_STOPS = 6;
const { width: W, height: H } = EUROPE_MAP;

export function EuropeMap({ jobs, open }: { jobs: PublicJob[]; open: number }) {
  const cities = mapCities(citiesOf(jobs));
  if (cities.length === 0) return null;
  const first = cities[0];
  const biggest = first.count;
  const search = (name: string) => `/search?q=${encodeURIComponent(name)}`;
  const side = pillSide(first.x, W);

  return (
    <figure className="m-0">
      <div className="relative mx-auto max-w-[34rem]">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Map of the UK, Spain, Germany, France and the Netherlands with a dot for each city that has open roles" className="block h-auto w-full">
          {/* Dashed orbit, a nod to the regatta course in the design reference. */}
          <ellipse cx={W / 2} cy={H / 2} rx={W / 2 - 4} ry={H / 2 - 4} fill="none" stroke="var(--muted)" strokeOpacity="0.5" strokeWidth="1" strokeDasharray="2 7" strokeLinecap="round" />
          <clipPath id="map-orbit">
            <ellipse cx={W / 2} cy={H / 2} rx={W / 2 - 4} ry={H / 2 - 4} />
          </clipPath>
          {/* Neighbours are cut at the orbit so the map has no hard edge. */}
          <path d={EUROPE_MAP.neighbours} fill="var(--sage)" fillOpacity="0.7" clipPath="url(#map-orbit)" />
          {EUROPE_MAP.highlighted.map((country) => (
            <path key={country.id} d={country.d} fill="var(--forest)" stroke="var(--surface)" strokeOpacity="0.55" strokeWidth="0.8" strokeLinejoin="round" />
          ))}
          {/* Smallest first, so the big dots never cover the small ones. */}
          {[...cities].reverse().map((city) => (
            // Decorative duplicate of the chips' links: out of the tab order so keyboard users don't hit 30 tiny targets.
            <a key={city.slug} href={search(city.name)} tabIndex={-1} aria-hidden="true">
              <circle cx={city.x} cy={city.y} r={dotRadius(city.count, biggest)} fill="var(--accent)" stroke="var(--surface)" strokeWidth="1.6" />
            </a>
          ))}
          <g data-crosshair transform={`translate(${first.x} ${first.y})`} fill="none" strokeLinecap="round">
            {/* A dark under-stroke keeps the light crosshair readable on the pale sea too. */}
            <g stroke="var(--foreground)" strokeOpacity="0.35" strokeWidth="3.6">
              <circle r="19" />
              <path d="M0-34V-13M0 13V34M-34 0H-13M13 0H34" />
            </g>
            <g stroke="var(--surface)" strokeWidth="1.8">
              <circle r="19" />
              <path d="M0-34V-13M0 13V34M-34 0H-13M13 0H34" />
              <circle data-ring r="27" strokeWidth="1.2" strokeDasharray="2 5" />
            </g>
          </g>
        </svg>
        <div data-pill aria-hidden="true" className="pointer-events-none absolute" style={{ left: `${(first.x / W) * 100}%`, top: `${(first.y / H) * 100}%` }}>
          <div
            data-pill-inner
            className="absolute top-0 whitespace-nowrap rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-lg sm:text-sm"
            style={side === "right" ? { left: 0, transform: "translate(1.9rem,-50%)" } : { left: 0, transform: "translate(calc(-100% - 1.9rem),-50%)" }}
          >
            <span data-map-name>{first.name}</span> · <span className="font-bold tabular-nums" data-map-count>{formatCount(first.count)}</span> open roles
          </div>
        </div>
        <p aria-hidden="true" className="absolute left-1 top-1 rounded-full border border-rule bg-surface px-3 py-1 text-xs text-muted">
          5 countries
        </p>
        <p aria-hidden="true" className="absolute bottom-1 right-1 rounded-full border border-rule bg-surface px-3 py-1 text-xs text-muted">
          {formatCount(open)} open roles
        </p>
      </div>
      <MapTour stops={cities.slice(0, TOUR_STOPS)} width={W} height={H} />
      <figcaption className="sr-only">Open early-career roles by city</figcaption>
      <ul className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
        {cities.map((city) => (
          <li key={city.slug}>
            <Link href={search(city.name)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rule bg-background/60 px-4 hover:border-foreground">
              {city.name} <span className="font-bold tabular-nums">{formatCount(city.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </figure>
  );
}
