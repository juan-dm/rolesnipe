// A company's mark on a small tile. If we have its icon (lib/public/logo-paths.ts,
// generated from the CC0 `simple-icons` data, no network at run time) it is
// drawn inline; otherwise a letter monogram on a tint picked from the slug, so
// the same company always gets the same colour.
// Brand marks belong to their owners and are shown only to identify the company.
import { LOGO_PATHS } from "../../lib/public/logo-paths";

/** Stable number from a string (same slug → same tint on server and browser). */
function hueOf(slug: string): number {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}

export function CompanyLogo({ name, slug, size = 40 }: { name: string; slug: string; size?: number }) {
  const logo = LOGO_PATHS[slug];
  const box = { width: size, height: size };
  if (logo) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-md border border-rule bg-surface"
        style={{ ...box, color: logo.hex ?? "var(--foreground)" }}
      >
        <svg role="img" aria-label={name} viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="currentColor">
          <path d={logo.path} />
        </svg>
      </span>
    );
  }
  const hue = hueOf(slug);
  const letter = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      role="img"
      aria-label={name}
      className="inline-flex shrink-0 items-center justify-center rounded-md font-semibold"
      // Pale tint with dark ink of the same hue: contrast stays above 7:1.
      style={{ ...box, background: `hsl(${hue} 55% 88%)`, color: `hsl(${hue} 55% 20%)`, fontSize: size * 0.45 }}
    >
      <span aria-hidden="true">{letter}</span>
    </span>
  );
}
