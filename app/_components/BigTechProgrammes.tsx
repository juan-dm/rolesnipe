// "Big tech student programmes": links to the official early-career pages of
// employers whose job boards we can't read (lib/public/big-tech.ts). Links only;
// we load nothing from these sites. Shown under the results on /search.
import { BIG_TECH_PROGRAMMES } from "../../lib/public/big-tech";

export function BigTechProgrammes() {
  return (
    <section aria-labelledby="big-tech-heading" className="mt-2 rounded-2xl border border-rule bg-surface p-5">
      <h2 id="big-tech-heading" className="text-lg font-semibold tracking-tight">
        Big tech student programmes
      </h2>
      <p className="mt-1 text-sm text-muted">We can&apos;t read these companies&apos; job boards, so here are their own student pages.</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {BIG_TECH_PROGRAMMES.map((programme) => (
          <li key={programme.slug}>
            <a
              href={programme.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 flex-col justify-center rounded-xl border border-rule px-3 py-2 text-sm hover:border-foreground"
            >
              <span className="font-semibold">
                {programme.name}
                <span aria-hidden="true"> ↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </span>
              {programme.note && <span className="text-xs text-muted">{programme.note}</span>}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
