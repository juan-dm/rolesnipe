// The stat cards at the top of a company page: small label over a big number
// with a dimmed unit. Server component, no JavaScript. Counts the whole page
// (before filters), like StatsPanel does for role pages.
import { COUNTRY_NAMES, countriesOf, earliestDeadline } from "../../lib/public/company-stats";
import { formatDate, formatPay, type PublicJob, type Stats } from "../../lib/public/jobs";

function Tile({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`rounded-2xl border border-rule bg-surface p-4 ${wide ? "sm:col-span-2" : ""}`}>
      <h2 className="text-sm text-muted">{label}</h2>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Figure({ value, unit }: { value: number | string; unit?: string }) {
  return (
    <p className="numeral text-4xl">
      {value}
      {unit && <span className="ml-1.5 text-lg font-medium text-muted">{unit}</span>}
    </p>
  );
}

export function CompanyStats({ jobs, stats }: { jobs: PublicJob[]; stats: Stats }) {
  const countries = countriesOf(jobs);
  const deadline = earliestDeadline(jobs);
  return (
    <section aria-label="Numbers for this company" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Tile label="Open early-career roles">
        <Figure value={stats.open} unit={stats.open === 1 ? "role" : "roles"} />
      </Tile>
      <Tile label="By level" wide>
        <dl className="flex gap-6">
          {(
            [
              ["intern", "internships"],
              ["graduate", "graduate"],
              ["junior", "junior"],
            ] as const
          ).map(([level, unit]) => (
            <div key={level}>
              <dd className="numeral text-4xl">{stats.byLevel[level]}</dd>
              <dt className="mt-1 text-sm text-muted">{unit}</dt>
            </div>
          ))}
        </dl>
      </Tile>
      <Tile label="Earliest deadline">
        {deadline ? (
          <>
            <p className="numeral text-3xl">{formatDate(deadline.date)}</p>
            <p className="mt-1 truncate text-sm text-muted" title={deadline.title}>
              {deadline.title}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">No listing states one</p>
        )}
      </Tile>
      <Tile label="Most asked for" wide>
        {stats.topStack.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {stats.topStack.map((item) => (
              <li key={item.name} className="rounded-full bg-accent-soft px-2.5 py-0.5 text-sm text-foreground">
                {item.name} <span className="text-muted">{item.count}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No stack stated</p>
        )}
      </Tile>
      <Tile label="Posted pay">
        {stats.pay ? (
          <>
            <p className="numeral text-3xl">{formatPay(stats.pay).replace(/ a (\w+)$/, "")}</p>
            <p className="mt-1 text-sm text-muted">
              a {stats.pay.period}, in {stats.pay.count} {stats.pay.count === 1 ? "listing" : "listings"}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">No listing states pay</p>
        )}
      </Tile>
      <Tile label="Countries">
        <ul className="flex flex-col gap-1 text-sm">
          {countries.map((country) => (
            <li key={country.code} className="flex justify-between gap-3">
              <span>{COUNTRY_NAMES[country.code] ?? country.code}</span>
              <span className="font-semibold">{country.count}</span>
            </li>
          ))}
        </ul>
      </Tile>
    </section>
  );
}
