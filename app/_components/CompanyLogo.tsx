// A company's mark on a small tile. If we have its icon (lib/public/logo-paths.ts,
// generated from the CC0 `simple-icons` data, no network at run time) it is
// drawn inline; else the logo saved from the company's own website (logo-files.ts); otherwise a designed monogram: the first letter in the site's
// italic serif on one of eight hand-picked tints, chosen from the company name
// so the same company always gets the same colour. Both kinds share one tile
// shape (rounded square, thin rule) so a list of mixed logos looks like a set.
// Brand marks belong to their owners and are shown only to identify the company.
import { LOGO_FILES } from "../../lib/public/logo-files";
import { LOGO_PATHS } from "../../lib/public/logo-paths";

// Tints sampled from the reference boards (sage, sand, blush, lemon, ice, mint,
// lilac, clay): a pale background and an ink of the same family. Ink on tint is
// above 7:1 in every pair.
const TINTS = [
  { bg: "#d5e2d8", ink: "#1d3a2c" },
  { bg: "#f0e3c8", ink: "#4a3410" },
  { bg: "#f7d9cf", ink: "#5a2111" },
  { bg: "#f2edb4", ink: "#47410d" },
  { bg: "#d8e6f1", ink: "#14324d" },
  { bg: "#d4efdd", ink: "#12452b" },
  { bg: "#e4def2", ink: "#33264f" },
  { bg: "#ebd0bb", ink: "#4a2a14" },
] as const;

/** Stable index from a string (same name → same tint on server and browser). */
export function tintOf(key: string): (typeof TINTS)[number] {
  let hash = 0;
  for (const char of key.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TINTS[hash % TINTS.length];
}

export function CompanyLogo({ name, slug, size = 40 }: { name: string; slug: string; size?: number }) {
  const logo = LOGO_PATHS[slug];
  const box = { width: size, height: size, borderRadius: size * 0.24 };
  if (logo) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center border border-rule bg-surface"
        style={{ ...box, color: logo.hex ?? "var(--foreground)" }}
      >
        <svg role="img" aria-label={name} viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="currentColor">
          <path d={logo.path} />
        </svg>
      </span>
    );
  }
  // Second source: the logo saved from the company's own website (public/logos/, our own domain).
  // A ".fill." file is an opaque icon with its own background and fills the tile; any other is padded.
  const file = LOGO_FILES[slug];
  if (file) {
    const fills = file.includes(".fill.");
    return (
      <span className="inline-flex shrink-0 items-center justify-center overflow-hidden border border-rule bg-white" style={box}>
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static files from our own domain */}
        <img
          src={`/logos/${file}`}
          alt={name}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          className={fills ? "h-full w-full object-cover" : "object-contain"}
          style={fills ? undefined : { width: size * 0.66, height: size * 0.66 }}
        />
      </span>
    );
  }
  const tint = tintOf(name);
  const letter = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      role="img"
      aria-label={name}
      className="serif inline-flex shrink-0 items-center justify-center"
      style={{ ...box, background: tint.bg, color: tint.ink, boxShadow: `inset 0 0 0 1px ${tint.ink}22`, fontSize: size * 0.62, lineHeight: 1 }}
    >
      <span aria-hidden="true" style={{ transform: `translateY(${size * 0.02}px)` }}>
        {letter}
      </span>
    </span>
  );
}
