// The RoleSnipe logo: a scan frame (four corner brackets) around a check mark, plus the
// lowercase wordmark. The frame uses the text colour; the check uses the marigold accent.
// Pure SVG + text, so it needs no image file and scales with the font size.
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 10V6a3 3 0 0 1 3-3h4" />
        <path d="M22 3h4a3 3 0 0 1 3 3v4" />
        <path d="M29 22v4a3 3 0 0 1-3 3h-4" />
        <path d="M10 29H6a3 3 0 0 1-3-3v-4" />
      </g>
      <path
        d="M10 16.5l4 4 8-9"
        stroke="var(--accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-forest sm:gap-2 dark:text-foreground">
      <LogoMark className="h-6 w-6 sm:h-7 sm:w-7" />
      <span className="text-xl font-extrabold sm:text-[1.4rem] leading-none tracking-tight">rolesnipe</span>
    </span>
  );
}
