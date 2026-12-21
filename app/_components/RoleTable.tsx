// The six roles as a table: how many early-career jobs each has (the bar is
// that count against the biggest role) and the cities with the most of them.
// Used on the home page and on /jobs. The numbers and bars are plain HTML; on
// the home page HomeMotion draws them in once (data-count, data-bar).
import Link from "next/link";
import { formatCount } from "../../lib/public/home";
import { citiesOf, earlyCareer, ROLES, type PublicJob } from "../../lib/public/jobs";

export function RoleTable({ jobs }: { jobs: PublicJob[] }) {
  const early = earlyCareer(jobs);
  const rows = ROLES.map((role) => {
    const ofRole = early.filter((job) => job.role_family === role.family);
    return { role, count: ofRole.length, cities: citiesOf(ofRole).slice(0, 5) };
  });
  const biggest = Math.max(1, ...rows.map((row) => row.count));
  return (
    <ul className="border-t border-foreground">
      {rows.map(({ role, count, cities }) => (
        <li key={role.slug} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-b border-rule py-3 md:grid-cols-[minmax(0,15rem)_minmax(0,12rem)_1fr] md:items-center">
          <h2 className="font-semibold">
            <Link href={`/jobs/${role.slug}`} className="hover:underline">
              {role.label}
            </Link>
          </h2>
          <div className="flex items-center gap-3 justify-self-end md:justify-self-stretch">
            <span className="min-w-9 text-right text-lg font-bold tabular-nums" data-count={count}>
              {formatCount(count)}
            </span>
            <span className="hidden h-2.5 flex-1 md:block" aria-hidden="true">
              <span className="bar block h-full origin-left rounded-r-sm" data-bar style={{ width: `${Math.max(3, (count / biggest) * 100)}%` }} />
            </span>
          </div>
          <ul className="col-span-2 flex flex-wrap gap-x-4 text-sm md:col-span-1">
            {cities.map((city) => (
              <li key={city.slug}>
                <Link href={`/jobs/${role.slug}/${city.slug}`} className="inline-block py-1.5 text-muted underline decoration-rule hover:text-foreground hover:decoration-foreground">
                  {city.name} <span className="tabular-nums">{city.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
