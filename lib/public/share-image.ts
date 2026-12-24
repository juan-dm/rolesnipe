import type { Metadata } from "next";
import { roleBySlug, type Role } from "./jobs";

export const imageSize = { width: 1200, height: 630 };
export const tagline = "Internships, graduate and junior roles from company job boards";

type Preview = { path: string; lines: string[] };

export const homePreview: Preview = { path: "home", lines: ["Early-career tech jobs", "in Europe"] };

// Keep the spelling used on the page, including accents and hyphens. Limit
// the alphabet to the bundled font so ImageResponse never fetches a fallback.
function validCity(name: string) {
  return name.length <= 40 && /^[A-Za-zÀ-ÖØ-öø-ÿŒœ]+(?:(?:\.? |[’'-])[A-Za-zÀ-ÖØ-öø-ÿŒœ]+)*$/.test(name);
}

export function rolePreview(role: Role, city?: string): Preview {
  const place = city && validCity(city) ? city : undefined;
  const lines = role.family === "fde_solutions"
    ? ["Solutions and forward", "deployed engineering jobs"]
    : [role.family === "swe" ? "Software jobs" : `${role.label} jobs`];
  return {
    path: `jobs/${role.slug}${place ? "/" + encodeURIComponent(place) : ""}`,
    lines: [...lines, `in ${place ?? "Europe"}`],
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
  if (kind === "home" && path.length === 1) return homePreview;
  if (kind === "companies" && path.length === 2) {
    const name = companies.get(slug);
    return name ? companyPreview({ slug, name }) : null;
  }
  if (kind === "jobs" && (path.length === 2 || (path.length === 3 && validCity(city)))) {
    const role = roleBySlug(slug);
    if (role) return rolePreview(role, city);
  }
  return null;
}
