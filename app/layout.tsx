import type { Metadata } from "next";
import { Fraunces, Hanken_Grotesk } from "next/font/google";
import Link from "next/link";
import { AuthHeader } from "./_components/AuthHeader";
import { AuthProvider } from "./_components/AuthProvider";
import { INDEXABLE, SITE_URL } from "../lib/public/site";
import "./globals.css";

// Two voices (style tile option 2, 21 Dec): Hanken Grotesk for the interface and body,
// Fraunces (a soft, high-contrast serif) for a few italic words in each headline.
// Both are free (SIL OFL) and served by next/font from our own domain.
const sans = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

// `opsz` is Fraunces' optical-size axis: big headline text gets the sharper, higher-contrast cut.
const serif = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

export const metadata: Metadata = {
  // Makes each page's relative canonical address absolute.
  metadataBase: new URL(SITE_URL),
  title: { default: "RoleSnipe", template: "%s | RoleSnipe" },
  description:
    "Internships, graduate and junior tech roles in the UK, Spain, Germany, France and the Netherlands.",
  // Not public yet: no search engine may list any page until Juan says "go
  // public". Three layers (this tag, the X-Robots-Tag header in next.config.ts
  // and robots.txt in app/robots.ts), all driven by INDEXABLE (lib/public/site.ts).
  // Google Search Console ownership check: renders <meta name="google-site-verification">.
  verification: { google: "xgiU_r40DRBWAXj4XLPnsx7VJk-UVjZoQboS21wG__g" },
  robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // The page gradient lives on <html> and <html> grows with the content, so the gradient
      // is laid over the whole document, not just the first screen (globals.css, .atmosphere).
      className={`${sans.variable} ${serif.variable} atmosphere min-h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col">
        <AuthProvider>
          <header>
            <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
              {/* Plain-text placeholder: the logo is not chosen yet (private/ui-second-pass/logo/). */}
              <Link href="/" className="display text-xl">
                RoleSnipe
              </Link>
              <div className="flex items-center gap-5 text-sm">
                <Link href="/search" className="hover:underline">
                  Search
                </Link>
                <Link href="/jobs" className="hover:underline">
                  Roles
                </Link>
                <AuthHeader />
              </div>
            </nav>
          </header>
          <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</div>
          <footer className="border-t border-rule px-4 py-6 text-center text-xs text-muted">
            Listings come from companies&apos; own public job boards. Details such as level, languages and visa were read from
            each posting by an AI and can be wrong: check the posting before you apply.{" "}
            <Link href="/privacy" className="underline">
              Privacy
            </Link>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
