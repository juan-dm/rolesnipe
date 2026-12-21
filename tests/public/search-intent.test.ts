// Tests for the search box's keyword parser (lib/public/search-intent.ts). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { matchesLeftover, parseIntent, queryWithout, queryWithoutWord } from "../../lib/public/search-intent";
import type { PublicJob } from "../../lib/public/jobs";

const CITIES = [
  { slug: "berlin", name: "Berlin" },
  { slug: "london", name: "London" },
  { slug: "amsterdam", name: "Amsterdam" },
  { slug: "paris", name: "Paris" },
  { slug: "zurich", name: "Zürich" },
  { slug: "frankfurt", name: "Frankfurt" },
  { slug: "boulogne-billancourt", name: "Boulogne-Billancourt" },
  { slug: "boulogne", name: "Boulogne" },
];

describe("parseIntent", () => {
  test("SWE internship in Berlin", () => {
    const intent = parseIntent("SWE internship in Berlin", CITIES);
    assert.equal(intent.family, "swe");
    assert.deepEqual(intent.levels, ["intern"]);
    assert.equal(intent.citySlug, "berlin");
    assert.deepEqual(intent.leftover, []);
    assert.deepEqual(intent.facets.map((f) => f.label), ["Berlin", "Internship", "Software engineering"]);
  });

  test("graduate data roles in London", () => {
    const intent = parseIntent("graduate data roles in London", CITIES);
    assert.equal(intent.family, "data");
    assert.deepEqual(intent.levels, ["graduate"]);
    assert.equal(intent.citySlug, "london");
    assert.deepEqual(intent.leftover, []);
  });

  test("AI internship amsterdam english only", () => {
    const intent = parseIntent("AI internship amsterdam english only", CITIES);
    assert.equal(intent.family, "ai");
    assert.deepEqual(intent.levels, ["intern"]);
    assert.equal(intent.citySlug, "amsterdam");
    assert.equal(intent.language, "en");
    assert.deepEqual(intent.leftover, []);
  });

  test("junior product jobs in Paris with visa", () => {
    const intent = parseIntent("junior product jobs in Paris with visa", CITIES);
    assert.equal(intent.family, "product");
    assert.deepEqual(intent.levels, ["junior"]);
    assert.equal(intent.citySlug, "paris");
    assert.equal(intent.needsVisa, true);
    assert.deepEqual(intent.leftover, []);
  });

  test("specific families beat the generic engineer word", () => {
    assert.equal(parseIntent("solutions engineer", CITIES).family, "fde_solutions");
    assert.equal(parseIntent("forward deployed engineer", CITIES).family, "fde_solutions");
    assert.equal(parseIntent("data engineer", CITIES).family, "data");
    assert.equal(parseIntent("machine learning engineer", CITIES).family, "ai");
    assert.equal(parseIntent("growth marketing", CITIES).family, "growth_gtm");
    assert.deepEqual(parseIntent("data engineer", CITIES).leftover, []);
  });

  test("other languages for 'intern' and accents", () => {
    assert.deepEqual(parseIntent("Praktikum", CITIES).levels, ["intern"]);
    assert.deepEqual(parseIntent("prácticas", CITIES).levels, ["intern"]);
    assert.deepEqual(parseIntent("stage", CITIES).levels, ["intern"]);
    assert.equal(parseIntent("jobs in zurich", CITIES).citySlug, "zurich");
    assert.equal(parseIntent("Zürich", CITIES).citySlug, "zurich");
  });

  test("a longer city name beats a shorter one", () => {
    assert.equal(parseIntent("intern in Boulogne Billancourt", CITIES).citySlug, "boulogne-billancourt");
    assert.equal(parseIntent("intern in Boulogne", CITIES).citySlug, "boulogne");
    // "Frankfurt am Main" is another spelling of Frankfurt (cities.ts).
    assert.equal(parseIntent("intern in Frankfurt am Main", CITIES).citySlug, "frankfurt");
    assert.equal(parseIntent("intern in Frankfurt", CITIES).citySlug, "frankfurt");
  });

  test("leftover words are kept; filler words are not", () => {
    const intent = parseIntent("python backend jobs at Stripe", CITIES);
    assert.equal(intent.family, "swe");
    assert.deepEqual(intent.leftover, ["python", "stripe"]);
  });

  test("way of working", () => {
    assert.deepEqual(parseIntent("remote intern", CITIES).modes, ["remote"]);
    assert.deepEqual(parseIntent("on site hybrid", CITIES).modes.sort(), ["hybrid", "onsite"]);
  });

  test("empty and odd input never throw", () => {
    const empty = parseIntent("   ", CITIES);
    assert.equal(empty.family, undefined);
    assert.deepEqual(empty.facets, []);
    assert.deepEqual(parseIntent("!!! ???", CITIES).leftover, []);
  });

  test("a facet's tag can be removed from the text, taking its 'in' along", () => {
    const intent = parseIntent("SWE internship in Berlin", CITIES);
    const city = intent.facets.find((f) => f.kind === "city")!;
    assert.equal(queryWithout(intent, city), "SWE internship");
    const level = intent.facets.find((f) => f.kind === "level")!;
    assert.equal(queryWithout(intent, level), "SWE in Berlin");
    const visa = parseIntent("junior jobs with visa", CITIES);
    assert.equal(queryWithout(visa, visa.facets.find((f) => f.kind === "visa")!), "junior jobs");
  });

  test("a leftover word can be removed from the text", () => {
    const intent = parseIntent("python intern", CITIES);
    assert.equal(queryWithoutWord(intent, "python"), "intern");
  });
});

describe("matchesLeftover", () => {
  const job = { title: "Backend Engineer (Python)", company_name: "Stripe", stack: ["Go", "Kubernetes"], cities: ["Zürich"], location: null } as unknown as PublicJob;
  test("every word must match, case and accents ignored", () => {
    assert.equal(matchesLeftover(job, []), true);
    assert.equal(matchesLeftover(job, ["python"]), true);
    assert.equal(matchesLeftover(job, ["stripe", "kubernetes"]), true);
    assert.equal(matchesLeftover(job, ["zurich"]), true);
    assert.equal(matchesLeftover(job, ["python", "rust"]), false);
  });
});
