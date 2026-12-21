// "What we read from every listing": four example facts as slightly tilted
// cards (the tilt is the CSS `rotate` property, so the GSAP reveal can move the
// cards with transform without undoing it). The values are generic examples,
// labelled as such, not claims about one job.
import Link from "next/link";

const EXAMPLES = [
  { label: "Graduating", value: "2027", tint: "bg-tag-mint", angle: "-3deg", shift: "sm:mt-0" },
  { label: "Languages", value: "English", tint: "bg-tag-peach", angle: "2.5deg", shift: "sm:mt-8" },
  { label: "Visa", value: "Sponsored", tint: "bg-tag-blush", angle: "2deg", shift: "sm:-mt-2" },
  { label: "Deadline", value: "Apply by 31 Dec", tint: "bg-surface", angle: "-2.5deg", shift: "sm:mt-6" },
] as const;

export function WhatWeRead() {
  return (
    <section aria-labelledby="read" className="mt-24 grid items-center gap-12 lg:mt-32 lg:grid-cols-[1fr_1.1fr]">
      <div data-reveal>
        <h2 id="read" className="display text-balance text-3xl sm:text-5xl">
          What we read from <span className="serif text-[1.12em]">every listing</span>
        </h2>
        <p className="mt-5 max-w-md text-lg text-muted">
          Each posting is read for the facts that decide whether you can apply, so you don&apos;t have to open forty tabs to find out.
        </p>
        <Link href="/search" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-foreground px-7 font-semibold text-background hover:opacity-90">
          Search the roles
        </Link>
      </div>
      <div>
        <ul className="grid grid-cols-2 items-start gap-x-4 gap-y-6 px-2 sm:gap-x-6">
          {EXAMPLES.map((example) => (
            <li
              key={example.label}
              data-reveal
              className={`rounded-2xl border border-rule p-4 text-tag-ink shadow-[0_18px_40px_-28px_rgba(22,25,26,0.55)] sm:p-5 ${example.tint} ${example.shift} ${example.tint === "bg-surface" ? "!text-foreground" : ""}`}
              style={{ rotate: example.angle }}
            >
              <div className="text-xs opacity-75">{example.label}</div>
              <div className="mt-1 flex items-center gap-2 text-balance text-base font-semibold sm:text-lg">
                <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" className="shrink-0 text-accent-ink">
                  <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {example.value}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center text-xs text-muted">Examples of the facts we read, not one real job.</p>
      </div>
    </section>
  );
}
