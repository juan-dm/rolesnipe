// The filter column shared by the role × city, company, /list and /search
// pages. Phones: a "Filters" button opens the form; a hidden checkbox does the
// opening, so it needs no JavaScript and static pages stay static. From lg up
// the form is always shown and the button is hidden.
import { activeFilterCount, type CityCount, type Filters } from "../../lib/public/jobs";
import type { SortChoice } from "../../lib/public/search";
import { FilterForm, type HideableGroup } from "./FilterForm";
import { FilterToggle } from "./FilterToggle";
import { UseMyProfile } from "./UseMyProfile";

export function FilterRail({
  filters,
  path,
  thisYear,
  hidden,
  hide,
  cities,
  sort,
}: {
  filters: Filters;
  path: string;
  thisYear: number;
  hidden?: Record<string, string>;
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
        <UseMyProfile path={path} hidden={hidden} />
      </div>
    </aside>
  );
}
