// The search box: a plain GET form to /search (works without JavaScript).
// It keeps the filters already in the address, so a new search doesn't throw
// away "graduating 2027"; the selected job and the page size reset.
export function SearchBar({ q, keep }: { q: string; keep: [string, string][] }) {
  return (
    <form method="get" action="/search" role="search" data-count="search" className="flex gap-2">
      {keep.map(([name, value], index) => (
        <input key={`${name}-${index}`} type="hidden" name={name} value={value} />
      ))}
      <label htmlFor="search-q" className="sr-only">
        Search roles
      </label>
      <input
        id="search-q"
        name="q"
        type="search"
        defaultValue={q}
        maxLength={200}
        placeholder="Try “SWE internship in Berlin”"
        autoComplete="off"
        className="min-h-12 min-w-0 flex-1 rounded-full border border-foreground/40 bg-surface px-5 text-base placeholder:text-muted"
      />
      <button type="submit" className="min-h-12 rounded-full bg-foreground px-6 text-sm font-semibold text-background hover:opacity-90">
        Search
      </button>
    </form>
  );
}
