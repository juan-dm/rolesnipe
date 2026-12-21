// The live numbers at the top of a page, as calm stat cards: a small label,
// a large number, the unit dimmed. They count the whole page (before the
// filters), so they don't jump around. Below: what the jobs ask for and what
// the ones that state pay offer.
import { formatPay, type Stats } from "../../lib/public/jobs";

function Card({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="rounded-2xl border border-rule bg-surface p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-2 flex items-baseline gap-1.5">
        <span className="numeral text-4xl">{value}</span>
        <span className="text-sm text-muted">{unit}</span>
      </dd>
    </div>
  );
}

export function StatsPanel({ stats }: { stats: Stats }) {
  return (
    <section aria-label="Numbers for this page" className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Card label="Open now" value={stats.open} unit="roles" />
        <Card label="Hiring" value={stats.companies} unit={stats.companies === 1 ? "company" : "companies"} />
        <Card label="Internships" value={stats.byLevel.intern} unit="roles" />
        <Card label="Graduate" value={stats.byLevel.graduate} unit="roles" />
        <Card label="Junior" value={stats.byLevel.junior} unit="roles" />
      </dl>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-rule bg-surface p-4">
          <h2 className="text-sm text-muted">Most asked for</h2>
          {stats.topStack.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {stats.topStack.map((item) => (
                <li key={item.name} className="rounded-full bg-background px-2.5 py-1 text-sm ring-1 ring-rule">
                  {item.name} <span className="text-muted">{item.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">No listing here names a stack.</p>
          )}
        </div>
        <div className="rounded-2xl border border-rule bg-surface p-4">
          <h2 className="text-sm text-muted">Posted pay</h2>
          {stats.pay ? (
            <p className="mt-2">
              <span className="numeral text-2xl">{formatPay(stats.pay)}</span>{" "}
              <span className="text-sm text-muted">
                in {stats.pay.count} {stats.pay.count === 1 ? "listing" : "listings"} that state it
              </span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">No listing here states pay.</p>
          )}
        </div>
      </div>
    </section>
  );
}
