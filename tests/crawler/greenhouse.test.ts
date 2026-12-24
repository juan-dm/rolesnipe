// Tests for lib/crawler/greenhouse.ts. Run: npm test
// Sample: a real job from charles's board (16 Dec 2026), cut down, plus
// a made-up US intern job that uses custom fields.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { greenhouse, parseGreenhouse } from "../../lib/crawler/greenhouse";
import { BoardNotFoundError } from "../../lib/crawler/fetch";
import { fakeGet, fixture, jsonFixture } from "./helpers";

describe("parseGreenhouse", () => {
  const [real, madeUp] = parseGreenhouse(jsonFixture("greenhouse.json"));

  test("reads a real job's fields", () => {
    assert.equal(real.externalId, "4982651101");
    assert.equal(real.title, "Business Development Representative (German Speaker) (m/f/d)");
    assert.equal(real.url, "https://job-boards.eu.greenhouse.io/charles/jobs/4982651101");
    assert.equal(real.location, "Berlin, hybrid");
    assert.equal(real.department, "Sales");
    assert.deepEqual(real.countries, ["DE"]);
    assert.equal(real.elsewhere, false);
    assert.equal(real.postedAt, "2026-09-22T11:39:25.000Z"); // first_published, in UTC
  });

  test("unescapes the description twice: once to HTML, then to text", () => {
    assert.ok(real.description?.startsWith("Business Development Representative (m/w/d)\n\nPermanent employee"));
    assert.equal(madeUp.description, "Made-up job & test.");
  });

  test("reads location and employment type from custom fields", () => {
    assert.equal(madeUp.location, "Hybrid; San Francisco, CA");
    assert.equal(madeUp.employmentType, "Intern");
    assert.deepEqual(madeUp.countries, []);
    assert.equal(madeUp.elsewhere, true);
    assert.equal(madeUp.postedAt, null); // no first_published, and updated_at isn't a posting date
  });

  test("throws if the answer has no jobs list", () => {
    assert.throws(() => parseGreenhouse({ error: "x" }), /jobs is not a list/);
  });

  test("a job whose link isn't a web address makes the whole list fail", () => {
    assert.throws(
      () => parseGreenhouse({ jobs: [{ id: 1, title: "X", absolute_url: "javascript:alert(1)" }] }),
      /isn't a web address/,
    );
  });
});

describe("where a Greenhouse job is", () => {
  const place = (location: string, offices: { name: string; location?: string | null }[], metadata: { name: string; value: unknown }[] = []) => {
    const [job] = parseGreenhouse({
      jobs: [{ id: 1, title: "Intern", absolute_url: "https://example.org/1", location: { name: location }, offices, metadata }],
    });
    return [job.countries, job.elsewhere];
  };

  test("a job abroad stays abroad, whatever office it's filed under", () => {
    assert.deepEqual(place("Belgrade, Serbia", [{ name: "Amsterdam", location: "Amsterdam, Netherlands" }]), [[], true]);
    assert.deepEqual(place("New York", [{ name: "London" }]), [[], true]);
    assert.deepEqual(place("Hybrid", [{ name: "London" }], [{ name: "Job Posting Location", value: ["Austin, TX"] }]), [[], true]);
  });

  test("a job in one of our countries doesn't pick up another office's country", () => {
    assert.deepEqual(place("Berlin, Germany", [{ name: "Berlin" }, { name: "Amsterdam" }]), [["DE"], false]);
  });

  test("a job in several places keeps ours", () => {
    assert.deepEqual(place("London; New York", [{ name: "New York" }]), [["GB"], true]);
    assert.deepEqual(place("Bosnia & Herzegovina", [{ name: "London" }]), [[], true]);
  });

  test("the office decides when the location names ours next to somewhere else", () => {
    for (const location of ["Remote (UK & US)", "Remote - US, UK", "UK, US", "New York, NY & London", "New York, NY, London, UK", "US or Europe", "Remote (US/EMEA)", "US & Europe", "Remote - US, Europe", "New York, Europe", "US OR Europe",
      "Cambridge; New York", "Birmingham or Dublin", "Dublin, Ireland; England", "New York; U.K.", "Remote (U.K. & US)", "U.S. and U.K.", "United States or European Union", "Boston, Lincolnshire"]) {
      assert.deepEqual(place(location, [{ name: "London" }])[0], ["GB"], location);
    }
    assert.deepEqual(place("US & THE NETHERLANDS", [{ name: "Amsterdam" }])[0], ["NL"]);
    assert.deepEqual(place("US, UK & Germany", [{ name: "London" }, { name: "Berlin" }])[0], ["GB", "DE"]);
    // Codes in a list: only "UK" is read as a country, so the offices fill in the rest.
    const four = [{ name: "London" }, { name: "Berlin" }, { name: "Paris" }, { name: "Amsterdam" }];
    assert.deepEqual(place("Remote - UK, DE, FR, NL", four)[0], ["GB", "DE", "FR", "NL"]);
    assert.deepEqual(place("Remote (U.K. & Germany)", four.slice(0, 2))[0], ["GB", "DE"]);
    // Places the site doesn't count next to one it does.
    assert.deepEqual(place("Cambridge, Berlin", four.slice(0, 2))[0], ["GB", "DE"]);
    assert.deepEqual(place("England & Germany", four.slice(0, 2))[0], ["GB", "DE"]);
    assert.deepEqual(place("Cambridge & New York", [{ name: "London" }])[0], ["GB"]);
    assert.deepEqual(place("London, Mannheim", four.slice(0, 2))[0], ["GB", "DE"]);
    for (const wide of ["Remote (UK & EU)", "Remote (UK & DACH)", "UK, EMEA"]) {
      assert.deepEqual(place(wide, four.slice(0, 2))[0], ["GB", "DE"], wide);
    }
    assert.deepEqual(place("Dublin OR Remote (EU)", [{ name: "Berlin" }])[0], ["DE"]);
    // Words we don't know never hide a job.
    assert.deepEqual(place("Zürich oder Remote (DACH)", [{ name: "Berlin" }])[0], ["DE"]);
    assert.deepEqual(place("Bruxelles ou Nice", [{ name: "Paris" }])[0], ["FR"]);
    assert.deepEqual(place("Remote (UK & Benelux)", [{ name: "London" }, { name: "Amsterdam" }])[0], ["GB", "NL"]);
    assert.deepEqual(place("Dublin or Remote (EEA)", [{ name: "Berlin" }])[0], ["DE"]);
    assert.deepEqual(place("Heidelberg or Warsaw, Poland", [{ name: "Berlin" }])[0], ["DE"]);
    for (const [location, office, country] of [
      ["Granada", "Madrid", "ES"], ["Remote - Granada", "Madrid", "ES"], ["Erlangen, BY", "Berlin", "DE"], ["Hilversum, NH", "Amsterdam", "NL"], ["Sabadell, CT", "Madrid", "ES"], ["Pamplona, NA", "Madrid", "ES"], ["Santa Cruz de Tenerife, CN", "Madrid", "ES"], ["Ireland, U.K. & EU", "London", "GB"],
      ["Niederlande, Polen", "Amsterdam", "NL"], ["Großbritannien, Italien", "London", "GB"], ["Pays-Bas, Belgique", "Amsterdam", "NL"], ["Heidelberg, Warsaw, Poland", "Berlin", "DE"], ["Guildford, Berlin, Germany", "London", "GB"],
    ]) assert.ok((place(location, [{ name: office }])[0] as string[]).includes(country), location);
    assert.deepEqual(place("Granada, Spain", [{ name: "London" }])[0], ["ES"]);
    // So a US town we don't know also needs its country, or a job in it stays as before.
    assert.deepEqual(place("Southfield, MI", [{ name: "London" }]), [["GB"], true]);
    assert.deepEqual(place("Southfield, MI, United States", [{ name: "London" }]), [[], true]);
    assert.deepEqual(place("Atlanta, GA, United States", [{ name: "London" }]), [[], true]);
    assert.deepEqual(place("Somewhere new, Atlantis", [{ name: "Berlin" }])[0], ["DE"]);
    assert.deepEqual(place("Amsterdam, North Holland, Netherlands", [{ name: "London" }]), [["NL"], false]);
    assert.deepEqual(place("South Wales or Dublin", [{ name: "London" }])[0], ["GB"]);
    assert.deepEqual(place("Cambridge, UK", four.slice(0, 2)), [["GB"], false]);
    assert.deepEqual(place("Remote (US, DE)", [{ name: "Berlin" }])[0], ["DE"]);
    assert.deepEqual(place("Berlin, DE", [{ name: "Berlin" }, { name: "Amsterdam" }]), [["DE"], false]);
    for (const abroad of ["Warsaw, Poland (EMEA)", "Zurich, Switzerland (DACH)", "Boston, New England", "Sydney, New South Wales", "Cambridge, United States", "Cambridge, MA", "Cambridge, Massachusetts", "Boston", "Birmingham, AL"]) {
      assert.deepEqual(place(abroad, [{ name: "London" }]), [[], true], abroad);
    }
  });

  test("the office decides when a remote option may reach our countries", () => {
    for (const [location, office, country] of [
      ["Dublin, Ireland (Remote EU)", "Madrid", "ES"], ["Zürich, Switzerland (Remote DACH)", "Berlin", "DE"], ["Remote, EMEA - Warsaw, Poland", "London", "GB"],
      ["New York; Remote", "London", "GB"], ["New York / Remote", "London", "GB"], ["Remote | Toronto, Canada", "Paris", "FR"],
    ]) assert.deepEqual(place(location, [{ name: office }]), [[country], true], location);
    // Remote inside one place abroad is still abroad.
    for (const abroad of ["New York (Remote)", "Remote - US", "Remote, Poland", "New York; Hybrid"]) {
      assert.deepEqual(place(abroad, [{ name: "London" }]), [[], true], abroad);
    }
  });

  test("a region of ours next to a country abroad is two places", () => {
    for (const [location, office, country] of [
      ["Bayern, Österreich", "Munich", "DE"], ["Baden-Württemberg, Schweiz", "Stuttgart", "DE"], ["Occitanie, Andorra", "Toulouse", "FR"],
      ["Galicia, Portugal", "Madrid", "ES"], ["Noord-Brabant, België", "Eindhoven", "NL"],
    ]) assert.deepEqual(place(location, [{ name: office }]), [[country], true], location);
    assert.deepEqual(place("Erlangen, Bayern, Germany", [{ name: "Amsterdam" }]), [["DE"], false]);
    assert.deepEqual(place("Hasselt, Limburg, Belgium", [{ name: "Amsterdam" }]), [[], true]);
  });

  test("the office decides when the location names no place", () => {
    assert.deepEqual(place("Headquarter", [{ name: "Berlin", location: "Berlin, Germany" }]), [["DE"], false]);
    assert.deepEqual(place("Hybrid", [{ name: "Austin", location: "Austin, Texas, United States" }]), [[], true]);
    assert.deepEqual(place("Wallingford", [{ name: "UK" }]), [["GB"], false]);
  });
});

describe("greenhouse.listJobs", () => {
  const url = "https://boards-api.greenhouse.io/v1/boards/charles/jobs?content=true";

  test("asks for the board with content=true", async () => {
    const { get, urls } = fakeGet({ [url]: fixture("greenhouse.json") });
    assert.equal((await greenhouse.listJobs("charles", get)).length, 2);
    assert.deepEqual(urls, [url]);
  });

  test("a missing board is BoardNotFoundError; a server error throws too", async () => {
    await assert.rejects(greenhouse.listJobs("charles", fakeGet({}).get), BoardNotFoundError);
    await assert.rejects(greenhouse.listJobs("charles", fakeGet({ [url]: 500 }).get), /HTTP 500/);
  });
});
