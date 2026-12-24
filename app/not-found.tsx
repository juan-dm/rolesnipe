// What an address that names no page shows, with status 404 (proxy.ts decides
// that for role, city and company addresses). Most people get here from an old
// link: a role × city page disappears when its last role closes. So it offers
// the search and the lists that always exist, instead of a dead end.
// Next.js sends this file's scripts with every page, so it uses the plain SearchBar:
// the home page's SearchBox would add its animation library to all of them.
import type { Metadata } from "next";
import Link from "next/link";
import { SearchBar } from "./_components/SearchBar";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

const LISTS = [
  { label: "All tech roles", href: "/search?group=tech" },
  { label: "Browse by role", href: "/jobs" },
  { label: "All companies", href: "/companies" },
];

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 py-8 text-center sm:py-16">
      <h1 className="display text-balance text-4xl sm:text-6xl">
        There is no <span className="serif text-[1.12em]">page</span> here
      </h1>
      <p className="text-balance text-lg text-muted">
        If this was a list of roles, the last one may have closed. Search what is open now, or start from one of these lists.
      </p>
      <SearchBar q="" keep={[["group", "tech"]]} />
      <ul className="flex flex-wrap justify-center gap-2" aria-label="Lists of roles">
        {LISTS.map((list) => (
          <li key={list.href}>
            <Link href={list.href} className="inline-flex min-h-11 items-center rounded-full border border-rule bg-surface px-4 text-sm hover:border-foreground">
              {list.label}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
