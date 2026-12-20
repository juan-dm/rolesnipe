// The "can I apply?" filters. A plain HTML form that reloads the same page
// with the choices in the address (?level=intern&year=2027&lang=en…), so it
// needs no JavaScript and every filtered list has its own shareable link.
import Link from "next/link";
import { EARLY_LEVELS, isFiltered, LANGUAGE_NAMES, LEVEL_LABELS, WORK_MODES, type Filters } from "../../lib/public/jobs";

const MODE_LABELS = { onsite: "On site", hybrid: "Hybrid", remote: "Remote" } as const;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-sm font-semibold">{title}</legend>
      <div className="flex flex-col gap-1 text-sm">{children}</div>
    </fieldset>
  );
}

function Check({ name, value, label, checked }: { name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className="size-4 accent-[var(--foreground)]" />
      {label}
    </label>
  );
}

// `hidden`: extra address parts to keep when the form reloads the page (the
// /list page needs its role and city kept).
export function FilterForm({ filters, path, thisYear, hidden }: { filters: Filters; path: string; thisYear: number; hidden?: Record<string, string> }) {
  const years = Array.from({ length: 6 }, (_, i) => thisYear + i);
  return (
    <form method="get" action={path} className="border-t border-foreground pt-3">
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-1">
        <Group title="Level">
          {EARLY_LEVELS.map((level) => (
            <Check key={level} name="level" value={level} label={LEVEL_LABELS[level]} checked={filters.levels.includes(level)} />
          ))}
        </Group>
        <Group title="I graduate in">
          <select name="year" aria-label="Graduation year" defaultValue={filters.gradYear ?? ""} className="rounded-sm border border-foreground/40 bg-background px-2 py-1">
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
        <Group title="Sort by">
          <select name="sort" aria-label="Sort by" defaultValue={filters.sort} className="rounded-sm border border-foreground/40 bg-background px-2 py-1">
            <option value="deadline">Deadline</option>
            <option value="newest">Newest</option>
          </select>
        </Group>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <button type="submit" className="rounded-sm bg-foreground px-4 py-1.5 text-sm font-semibold text-background">
          Show jobs
        </button>
        {isFiltered(filters) && (
          <Link href={hidden && Object.keys(hidden).length > 0 ? `${path}?${new URLSearchParams(hidden).toString()}` : path} className="text-sm underline">
            Reset
          </Link>
        )}
      </div>
    </form>
  );
}
