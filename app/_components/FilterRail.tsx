// The filter column shared by the role × city, company, /list and /search
// pages. Phones: a "Filters" button opens the form; a hidden checkbox does the
// opening, so it needs no JavaScript and static pages stay static. From lg up
// the form is always shown and the button is hidden.
import Link from "next/link";
import { activeFilterCount, type CityCount, type Filters } from "../../lib/public/jobs";
import { listAddress } from "../../lib/public/list-address";
import type { SortChoice } from "../../lib/public/search";
import { FilterForm, type HideableGroup } from "./FilterForm";
import { FilterToggle } from "./FilterToggle";
import { UseMyProfile } from "./UseMyProfile";

export function FilterRail({
  filters,
  path,
  thisYear,
  hidden,
  share,
  hide,
  cities,
  sort,
}: {
  filters: Filters;
  path: string;
  thisYear: number;
  hidden?: Record<string, string>;
  /** Where "Share this list" points (role and city slugs); left out: no share link. */
  share?: { role?: string; city?: string };
  /** Groups the page's path already fixes (role, city): not shown. */
  hide?: HideableGroup[];
  /** The cities the City group offers. */
  cities?: CityCount[];
  /** The orders to offer, if not the usual two. */
  sort?: SortChoice;
}) {
  const count = activeFilterCount(filters);
  return (
    <aside aria-label="Filters" className="lg:sticky lg:top-4 lg:self-start">
      <FilterToggle />
      <label
        htmlFor="filters-toggle"
        className="flex min-h-11 cursor-pointer items-center rounded-full border border-foreground/40 bg-surface px-4 text-sm font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground peer-checked:mb-3 lg:hidden"
      >
        <span>{count > 0 ? `Filters (${count})` : "Filters"}</span>
      </label>
      <div id="filter-panel" className="hidden flex-col gap-3 peer-checked:flex lg:flex lg:max-h-[60dvh]">
        <FilterForm filters={filters} path={path} thisYear={thisYear} hidden={hidden} hide={hide} cities={cities} sort={sort} />
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1">
          <UseMyProfile path={path} hidden={hidden} />
          {share && (
            <Link href={listAddress(filters, share)} className="inline-flex min-h-11 items-center text-sm underline lg:min-h-0">
              Share this list
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
