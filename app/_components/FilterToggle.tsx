"use client";

// CSS opens the panel even before hydration. On short screens, bring its
// actions into view without moving the page if they are already visible.
export function FilterToggle() {
  return (
    <input
      type="checkbox"
      id="filters-toggle"
      aria-controls="filter-panel"
      className="peer sr-only lg:hidden"
      onChange={({ currentTarget }) => {
        if (currentTarget.checked) {
          document.getElementById("filter-panel")?.scrollIntoView({ block: "nearest" });
        }
      }}
    />
  );
}
