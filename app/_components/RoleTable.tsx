// The roles as cards: how many early-career jobs each has (the bar is that
// count against the biggest role) and its top cities as links to the role × city
// pages. /jobs shows all six alike. The home page (techFirst) shows the five tech
// roles, then growth and sales as one quieter card. The title and each city pill are
// separate links (no link inside a link); numbers and bars are plain HTML and,
// on the home page, HomeMotion draws them in once (data-count, data-bar).
import Link from "next/link";
import { formatCount } from "../../lib/public/home";
import { roleCards, splitLastWord, techFirstCards } from "../../lib/public/home-sections";
import type { PublicJob } from "../../lib/public/jobs";

// Pastel tags from the tokens; ink text on all of them.
const TAGS = ["bg-tag-mint", "bg-tag-peach", "bg-tag-blush"] as const;

export function RoleTable({ jobs, heading = "h2", techFirst = false }: { jobs: PublicJob[]; heading?: "h2" | "h3"; techFirst?: boolean }) {
  const { tech: cards, growth } = techFirst ? techFirstCards(jobs) : { tech: roleCards(jobs), growth: [] };
  const biggest = Math.max(1, ...cards.map((card) => card.count));
  const Heading = heading;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(({ role, count, share, cities }, index) => {
        const [lead, last] = splitLastWord(role.label);
        return (
          <li
            key={role.slug}
            className="group flex flex-col rounded-3xl border border-rule bg-surface p-6 shadow-[0_18px_40px_-28px_rgba(22,25,26,0.5)] motion-safe:transition-transform motion-safe:duration-300 hover:-translate-y-1 focus-within:-translate-y-1"
          >
            <div className="flex items-start justify-between gap-3">
              <Heading className="display text-xl text-balance sm:text-2xl">
                <Link href={`/jobs/${role.slug}`} className="underline decoration-transparent hover:decoration-foreground">
                  {lead}
                  <span className="serif text-[1.1em]">{last}</span>
                </Link>
              </Heading>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-tag-ink ${TAGS[index % TAGS.length]}`}>
                {Math.round(share * 100)}% of {techFirst ? "tech roles" : "roles"}
              </span>
            </div>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="numeral text-6xl" data-count={count}>
                {formatCount(count)}
              </span>
              <span className="text-sm text-muted">open roles</span>
            </div>
            <div className="mt-4 h-2 rounded-full bg-rule/60" aria-hidden="true">
              <span className="bar block h-full origin-left rounded-full" data-bar style={{ width: `${Math.max(3, (count / biggest) * 100)}%` }} />
            </div>
            <ul className="mt-6 flex flex-wrap gap-2" aria-label={`Top cities for ${role.label}`}>
              {cities.map((city) => (
                <li key={city.slug}>
                  <Link
                    href={`/jobs/${role.slug}/${city.slug}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rule px-4 text-sm hover:border-foreground"
                  >
                    {city.name} <span className="font-bold tabular-nums">{city.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
      {growth.map(({ role, count }) => (
        <li key={role.slug} className="flex flex-col justify-center rounded-3xl border border-dashed border-foreground/30 p-6">
          <p className="text-sm text-muted">Not looking for a tech role?</p>
          <Heading className="mt-1 text-lg font-semibold">
            <Link href={`/jobs/${role.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
              {role.label}
            </Link>
          </Heading>
          <p className="text-sm text-muted">
            {formatCount(count)} open {count === 1 ? "role" : "roles"}
          </p>
        </li>
      ))}
    </ul>
  );
}
