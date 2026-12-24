import assert from "node:assert/strict";
import { test } from "node:test";
import { readCompanies } from "../../lib/company-csv";
import { CITY_NAMES } from "../../lib/public/cities";
import { ROLES, roleBySlug } from "../../lib/public/jobs";
import { companyPreview, homePreview, previewForPath, rolePreview, shareMetadata, tagline } from "../../lib/public/share-image";

const software = roleBySlug("software-engineering")!;
const companies = new Map(readCompanies().map(({ slug, name }) => [slug, name]));

test("shared titles identify the page without job counts or dates", () => {
  const company = { name: "Datadog", slug: "datadog", count: 123 };
  const previews = [homePreview, rolePreview(software), rolePreview(software, "Berlin"), companyPreview(company)];
  assert.deepEqual(previews.map(({ lines }) => lines.join(" ")), [
    "Early-career tech jobs in Europe",
    "Software jobs in Europe",
    "Software jobs in Berlin",
    "Early-career jobs at Datadog",
  ]);
  for (const preview of previews) {
    assert.doesNotMatch(preview.lines.join(" ") + tagline, /\d/);
    const metadata = shareMetadata(preview);
    const images = metadata.openGraph.images;
    assert.equal(images[0].alt, `RoleSnipe — ${preview.lines.join(" ")}. ${tagline}.`);
    assert.deepEqual(images, metadata.twitter.images);
    assert.deepEqual(previewForPath(preview.path.split("/"), companies), preview);
  }
  assert.equal(companyPreview({ slug: "n26", name: "N26" }).lines[1], "N26");
});

test("the image keeps full company, role and city names, including the longest ones", () => {
  for (const [slug, name] of companies) {
    const preview = previewForPath(["companies", slug], companies);
    assert.deepEqual(preview?.lines, ["Early-career jobs at", name]);
  }
  const cities = [...Object.values(CITY_NAMES), "Berlin", "Madrid", "Amsterdam", "Stuttgart"];
  for (const role of ROLES) {
    for (const city of cities) {
      const preview = rolePreview(role, city);
      assert.equal(preview.lines.join(" "), `${role === software ? "Software" : role.label} jobs in ${city}`);
      assert.deepEqual(previewForPath(preview.path.split("/").map(decodeURIComponent), companies), preview);
    }
  }
});

test("a city the site doesn't know gets an image without a place, never its own words", () => {
  for (const city of ["Saint-Ouen-sur-Seine", "Tokyo"]) {
    const preview = rolePreview(software, city);
    assert.doesNotMatch(shareMetadata(preview).openGraph.images[0].alt, /Europe|Tokyo|Saint/);
    assert.deepEqual(previewForPath(preview.path.split("/"), companies), preview);
  }
  assert.equal(previewForPath(["jobs", software.slug, "Anything you like"], companies), null);
});

test("bad image paths do not cause a render or a lookup on the site", () => {
  for (const path of ["companies/unknown", "jobs/unknown", "jobs/data/Berlin/extra", "jobs/data/🌍", "jobs/data/" + "a".repeat(100)]) {
    assert.equal(previewForPath(path.split("/"), companies), null);
  }
});
