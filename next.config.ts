import type { NextConfig } from "next";
import { retiredCitySlugs } from "./lib/public/cities";
import { INDEXABLE, movedRedirects } from "./lib/public/site";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Files named *.local.tsx are pages in `npm run dev` only (/demo-tracker), never in a build.
  pageExtensions: [...(process.env.NODE_ENV === "development" ? ["local.tsx"] : []), "tsx", "ts", "jsx", "js"],
  // Not public yet: tell search engines not to list any page. One of three
  // layers, all driven by INDEXABLE in lib/public/site.ts (with the robots meta
  // tag in app/layout.tsx and app/robots.ts).
  async headers() {
    if (INDEXABLE) return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  // City pages exist once per city, under the English-ish slug (lib/public/cities.ts):
  // /jobs/data/munchen goes to /jobs/data/munich for good.
  async redirects() {
    const cities = retiredCitySlugs().map(([from, to]) => ({
      source: `/jobs/:role/${from}`,
      destination: `/jobs/:role/${to}`,
      permanent: true,
    }));
    return [...movedRedirects(), ...cities];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
