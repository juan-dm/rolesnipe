import type { Metadata } from "next";
import { CITY_NAMES } from "./cities";
import { EUROPE_MAP } from "./europe-map";
import { roleBySlug, type Role } from "./jobs";

export const imageSize = { width: 1200, height: 630 };
export const tagline = "Internships, graduate and junior roles from company job boards";

type Preview = { path: string; lines: string[] };

export const homePreview: Preview = { path: "home", lines: ["Early-career tech jobs", "in Europe"] };
/** For places we don't know. It names none, because a job can also be in Tokyo. */
export const placelessPreview: Preview = { path: "tech-jobs", lines: ["Early-career", "tech jobs"] };

// Only cities the site knows (the ones the rules read, spelled as on the page), so nobody
// can put their own words in a RoleSnipe image. Other cities get an image without a place.
const cities = new Set([...Object.values(EUROPE_MAP.cities).map(({ name }) => name), ...Object.values(CITY_NAMES)]);

export function rolePreview(role: Role, city?: string): Preview {
  if (city && !cities.has(city)) return placelessPreview;
  const lines = role.family === "fde_solutions"
    ? ["Solutions and forward", "deployed engineering jobs"]
    : [role.family === "swe" ? "Software jobs" : `${role.label} jobs`];
  return {
    path: `jobs/${role.slug}${city ? "/" + encodeURIComponent(city) : ""}`,
    lines: [...lines, `in ${city ?? "Europe"}`],
  };
}

export function companyPreview(company: { slug: string; name: string }): Preview {
  return { path: `companies/${company.slug}`, lines: ["Early-career jobs at", company.name] };
}

// The layout's metadataBase resolves both URLs against the public site.
export function shareMetadata({ path, lines }: Preview) {
  const image = {
    url: `/share/${path}`,
    alt: `RoleSnipe — ${lines.join(" ")}. ${tagline}.`,
    ...imageSize,
    type: "image/png",
  };
  return {
    openGraph: { images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
  } satisfies Metadata;
}

export function previewForPath(path: string[], companies: ReadonlyMap<string, string>): Preview | null {
  const [kind, slug, city] = path;
  if (kind === homePreview.path && path.length === 1) return homePreview;
  if (kind === placelessPreview.path && path.length === 1) return placelessPreview;
  if (kind === "companies" && path.length === 2) {
    const name = companies.get(slug);
    return name ? companyPreview({ slug, name }) : null;
  }
  if (kind === "jobs" && (path.length === 2 || (path.length === 3 && cities.has(city)))) {
    const role = roleBySlug(slug);
    if (role) return rolePreview(role, city);
  }
  return null;
}
