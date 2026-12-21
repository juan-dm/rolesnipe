// The "can I apply?" filters. A plain HTML form that reloads the same page
// with the choices in the address (?level=intern&year=2027&lang=en…), so it
// needs no JavaScript and every filtered list has its own shareable link.
import Link from "next/link";
import { CLOSES_WINDOWS, EARLY_LEVELS, isFiltered, LANGUAGE_NAMES, LEVEL_LABELS, ROLES, WORK_MODES, type CityCount, type Filters } from "../../lib/public/jobs";
import { COUNTRIES } from "../../lib/countries";

const COUNTRY_NAMES: Record<string, string> = { GB: "United Kingdom", ES: "Spain", DE: "Germany", FR: "France", NL: "Netherlands" };

/** Groups a page can leave out because its path already fixes them (/jobs/<role>/<city>, /list?role=…). */
export type HideableGroup = "role" | "city";

const MODE_LABELS = { onsite: "On site", hybrid: "Hybrid", remote: "Remote" } as const;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{title}</legend>
      <div className="flex flex-col gap-0.5 text-sm">{children}</div>
    </fieldset>
  );
}

function Check({ name, value, label, checked }: { name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 lg:min-h-8">
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className="size-5 accent-[var(--foreground)] lg:size-4" />
      {label}
    </label>
  );
}

// `hidden`: extra address parts to keep when the form reloads the page (the
// /list page needs its role and city kept).
export function FilterForm({
  filters,
  path,
  thisYear,
  hidden,
  hide = [],
  cities = [],
}: {
  filters: Filters;
  path: string;
  thisYear: number;
  hidden?: Record<string, string>;
  hide?: HideableGroup[];
  /** The cities to offer (most jobs first, about 12). Any city already in the address is added. */
  cities?: CityCount[];
}) {
  const offered = [...cities];
  for (const slug of filters.cities) if (!offered.some((city) => city.slug === slug)) offered.push({ slug, name: slug.replace(/-/g, " "), count: 0 });
  const years = Array.from({ length: 6 }, (_, i) => thisYear + i);
  return (
    <form method="get" action={path} className="rounded-2xl border border-rule bg-surface p-4">
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-1">
        <Group title="Level">
          {EARLY_LEVELS.map((level) => (
            <Check key={level} name="level" value={level} label={LEVEL_LABELS[level]} checked={filters.levels.includes(level)} />
          ))}
        </Group>
        {!hide.includes("role") && (
          <Group title="Role">
            {ROLES.map((role) => (
              <Check key={role.family} name="role" value={role.family} label={role.label} checked={filters.roles.includes(role.family)} />
            ))}
          </Group>
        )}
        <Group title="Country">
          {COUNTRIES.map((code) => (
            <Check key={code} name="country" value={code} label={COUNTRY_NAMES[code]} checked={filters.countries.includes(code)} />
          ))}
        </Group>
        {!hide.includes("city") && offered.length > 0 && (
          <Group title="City">
            {offered.map((city) => (
              <Check key={city.slug} name="city" value={city.slug} label={city.name} checked={filters.cities.includes(city.slug)} />
            ))}
          </Group>
        )}
        <Group title="I graduate in">
          <select name="year" aria-label="Graduation year" defaultValue={filters.gradYear ?? ""} className="min-h-11 rounded-lg border border-foreground/40 bg-background px-2 lg:min-h-9">
            <option value="">Any year</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          <span className="text-xs text-muted">Hides jobs that state other years.</span>
        </Group>
        <Group title="I speak">
          {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
            <Check key={code} name="lang" value={code} label={name} checked={filters.languages.includes(code)} />
          ))}
        </Group>
        <Group title="Work">
          {WORK_MODES.map((mode) => (
            <Check key={mode} name="mode" value={mode} label={MODE_LABELS[mode as keyof typeof MODE_LABELS]} checked={filters.modes.includes(mode)} />
          ))}
          <Check name="visa" value="1" label="I need visa sponsorship" checked={filters.needsVisa} />
          <span className="text-xs text-muted">These two only show jobs that say so.</span>
        </Group>
        <Group title="Deadline">
          <select name="closes" aria-label="Deadline within" defaultValue={filters.closesInDays ?? ""} className="min-h-11 rounded-lg border border-foreground/40 bg-background px-2 lg:min-h-9">
            <option value="">Any time</option>
            {CLOSES_WINDOWS.map((days) => (
              <option key={days} value={days}>
                Within {days} days
              </option>
            ))}
          </select>
          <span className="text-xs text-muted">Only shows jobs that state a deadline.</span>
        </Group>
        <Group title="Sort by">
          <select name="sort" aria-label="Sort by" defaultValue={filters.sort} className="min-h-11 rounded-lg border border-foreground/40 bg-background px-2 lg:min-h-9">
            <option value="deadline">Deadline</option>
            <option value="newest">Newest</option>
          </select>
        </Group>
      </div>
      <div className="mt-5 flex items-center gap-4">
        <button type="submit" className="min-h-11 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90 lg:min-h-9">
          Show jobs
        </button>
        {isFiltered(filters) && (
          <Link href={hidden && Object.keys(hidden).length > 0 ? `${path}?${new URLSearchParams(hidden).toString()}` : path} className="inline-flex min-h-11 items-center text-sm underline lg:min-h-0">
            Reset
          </Link>
        )}
      </div>
    </form>
  );
}
