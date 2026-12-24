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

// Made-up jobs, with the locations and wording of real ones (24 Dec 2026).
describe("a job abroad filed under a local office", () => {
  const SILENT = "You will build trading software with a mentor for 12 weeks.";
  const place = (location: string, office: string, content = SILENT, title = "Intern") => {
    const [job] = parseGreenhouse({
      jobs: [{ id: 1, title, absolute_url: "https://example.org/1", location: { name: location }, offices: [{ name: office }], content }],
    });
    return { countries: job.countries, elsewhere: job.elsewhere };
  };
  const ABROAD = { countries: [], elsewhere: true };

  test("doesn't count as local when the advert never names one of our countries", () => {
    for (const location of ["New York", "New York, NY, United States", "Montreal,Quebec,Canada", "Sydney,  Australia", "Singapore ", "Warsaw", "Lisbon, Portugal - Portugal", "United States; Canada", "Dublin, IE"]) {
      assert.deepEqual(place(location, "London"), ABROAD, location);
    }
    assert.deepEqual(place("New York", "London", `${SILENT} Contact us about your future.`), ABROAD);
  });

  test("reads the place from custom fields too", () => {
    const [job] = parseGreenhouse({
      jobs: [{
        id: 1, title: "Intern", absolute_url: "https://example.org/1", content: SILENT,
        location: { name: "Hybrid" }, offices: [{ name: "Paris" }], metadata: [{ name: "Job Posting Location", value: ["Dubai, UAE"] }],
      }],
    });
    assert.deepEqual({ countries: job.countries, elsewhere: job.elsewhere }, ABROAD);
  });

  test("stays when the title or the advert names one of our countries", () => {
    assert.deepEqual(place("Seoul", "Madrid", SILENT, "Growth Associate (Korean Speaker - based in Madrid)").countries, ["ES"]);
    for (const advert of [
      "Available Locations: Austin, TX; Lisbon, PT; London, UK.",
      "The role can be based in London or New York, US.",
      "This is a 12 week paid internship in either Amsterdam, Belgrade or Berlin.",
      "Stage basé au Royaume-Uni ou à Dubai.",
      "Stage basé à Londres ou à New York.",
      "Our teams sit in Cambridge and New York.",
      "Location: Select regions within North America and Europe",
      "Open to candidates across EMEA.",
      "You can live in any European country.",
      "Remote for E.U. residents.",
      "Arbeitsort: Großbritannien oder New York.",
      "Standort ist Straßburg oder New York.",
      "Based in Birmingham or New York.",
      "Unsere Büros: Muenchen und New York.",
    ]) {
      assert.deepEqual(place("New York", "London", advert).countries, ["GB"], advert);
    }
  });

  test("stays when the advert is empty: it can't say where the job is", () => {
    assert.deepEqual(place("New York", "London", "").countries, ["GB"]);
  });

  test("stays when any word of the location isn't a known place abroad", () => {
    for (const [location, office, country] of [
      // From Codex's review of the first version (#22).
      ["New York (Hybrid) OR Remote", "London", "GB"],
      ["Remote (Europa), Österreich", "Berlin", "DE"],
      ["Remoto (UE) - Irlanda", "Madrid", "ES"],
      ["Télétravail (UE), Belgique", "Paris", "FR"],
      ["Baden-Wuerttemberg, Schweiz", "Munich", "DE"],
      ["Noord Brabant, België", "Amsterdam", "NL"],
      ["Bayern [Remote], Österreich", "Munich", "DE"],
      ["Nice, Monaco", "Paris", "FR"],
      // Others that are easy to misread.
      ["Headquarter", "Berlin", "DE"],
      ["US or Europe", "London", "GB"],
      ["UK & US", "London", "GB"],
      ["New York, NY & London", "London", "GB"],
      ["Cambridge; New York", "London", "GB"],
      ["Granada", "Madrid", "ES"],
      ["Boston, Lincolnshire", "London", "GB"],
      ["Hilversum, NH", "Amsterdam", "NL"],
      ["Remote - US", "London", "GB"],
      ["Aarhus, Denmark", "Berlin", "DE"], // really abroad: a town we don't know keeps it
    ]) {
      assert.deepEqual(place(location, office).countries, [country], location);
    }
  });

  test("a job with one of our places in its location is placed as before", () => {
    assert.deepEqual(place("London; New York", "Berlin"), { countries: ["GB", "DE"], elsewhere: true });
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
