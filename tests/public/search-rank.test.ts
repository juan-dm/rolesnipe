// Tests for the ranked text search (lib/public/search-rank.ts). Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { ALIAS_WORDS, closestJobs, editDistance, fold, isSwap, parseQuery, queryWithout, rankJobs, shortTypo, wordQuality } from "../../lib/public/search-rank";
import type { PublicJob } from "../../lib/public/jobs";

let nextId = 1;
function job(changes: Partial<PublicJob> = {}): PublicJob {
  const id = nextId++;
  return {
    id, title: `Job ${id}`, url: `https://example.com/${id}`, location: null, countries: ["DE"], posted_at: null,
    first_seen_at: "2026-12-10T10:00:00Z", company_id: 1, company_name: "Acme", company_slug: "acme", company_category: null,
    level: "intern", role_family: "swe", cities: ["Berlin"], work_mode: "not_stated", grad_year_min: null, grad_year_max: null,
    languages_required: [], duration_months: null, start_date: null, visa_sponsorship: "not_stated", student_agreement: "not_stated",
    deadline: null, salary_min: null, salary_max: null, salary_currency: null, salary_period: null, stack: [], ...changes,
  };
}
const order = (jobs: PublicJob[], q: string, cities: string[] = ["Berlin", "Munich"]) =>
  rankJobs(jobs, parseQuery(q, cities)).full.map((ranked) => ranked.job.id);

describe("folding and distance", () => {
  test("fold removes accents and case", () => {
    assert.equal(fold("MÜNCHEN Zürich Köln"), "munchen zurich koln");
    assert.equal(fold("Straße"), "strasse", "the database function folds ß to ss too");
  });
  test("a swap of neighbours is one change", () => {
    assert.equal(editDistance("teh", "the"), 1);
    assert.equal(editDistance("palentir", "palantir"), 1);
  });
  test("word quality: exact > start of word > typo, and no matches by accident", () => {
    assert.equal(wordQuality("data", "data", false), 1);
    assert.equal(wordQuality("market", "marketing", false) > wordQuality("markting", "marketing", true), true);
    assert.equal(wordQuality("data", "databricks", true), 0, "a short word is not the start of a long company name");
    assert.equal(wordQuality("ai", "air", true), 0, "short words match exactly only");
    assert.equal(wordQuality("praktikum", "pflichtpraktikum", false) > 0, true);
  });
});

describe("parseQuery", () => {
  test("filler words are dropped, phrases kept together", () => {
    const query = parseQuery("jobs in go to market for the intern", []);
    assert.deepEqual(query.concepts.map((c) => c.text), ["go to market", "intern"]);
  });
  test("a city in another language is the same city", () => {
    const query = parseQuery("praktikum münchen", ["Munich"]);
    assert.equal(query.concepts[1].city, "munich");
    assert.equal(query.concepts[1].modifier, true);
  });
  test("a typo in a known phrase still finds the phrase", () => {
    assert.equal(parseQuery("machin learning", []).concepts.length, 1);
  });
  test("queryWithout takes only that concept's words out", () => {
    const query = parseQuery("swe intern berlin", ["Berlin"]);
    assert.equal(queryWithout(query, query.concepts[1]), "swe berlin");
  });
  test("multilingual request openings and connectors leave the role and preferences", () => {
    const query = parseQuery("Ich suche ein Praktikum im Vertrieb in Berlin mit Deutsch und Python", ["Berlin"]);
    assert.deepEqual(query.concepts.map((concept) => concept.text), ["Praktikum", "Vertrieb", "Berlin", "Deutsch", "Python"]);
    assert.equal(queryWithout(query, query.concepts[2]), "Ich suche ein Praktikum im Vertrieb in mit Deutsch und Python");
    assert.deepEqual(parseQuery("Busco").concepts.map((concept) => concept.text), ["Busco"]);
    assert.ok(parseQuery("software engineer MIT internship").concepts.some((concept) => concept.text === "MIT"));
  });
  test("contextual filler preserves exact phrases, negation, and city boundaries", () => {
    const query = parseQuery("Je cherche un stage de service client sans visa avec Python à Lyon", ["Lyon"]);
    assert.deepEqual(query.concepts.map((concept) => concept.text), ["stage", "service client", "sans", "visa", "Python", "Lyon"]);
    const cities = parseQuery("stage Paris avec Lyon", ["Paris", "Lyon"]);
    assert.deepEqual(cities.concepts.map((concept) => concept.city), [undefined, "paris", "lyon"]);
  });
  test("localized month counts make a single removable concept", () => {
    for (const phrase of ["6-month", "six mois", "sechs Monate", "seis meses", "zes maanden", "half a year"]) {
      const query = parseQuery(`intern ${phrase} Berlin`, ["Berlin"]);
      const duration = query.concepts[1];
      assert.equal(duration.text, phrase);
      assert.equal(duration.meta.durationMonths, 6);
      assert.equal(queryWithout(query, duration), "intern Berlin");
    }
  });
  test("ranges, bounds and invalid counts stay out of exact duration matching", () => {
    for (const phrase of ["3–6 months", "three to six months", "3 months to 6 months", "between 3 and 6 months", "6 months or more", "at least 6 months", "mindestens sechs Monate", "hasta 6 meses", ">= 6 months", "3.5 months", "0 months", "61 months"]) {
      assert.ok(parseQuery(`intern ${phrase}`).concepts.every((concept) => concept.meta.durationMonths === undefined), phrase);
    }
  });
});

describe("rankJobs", () => {
  test("synonyms: gtm finds growth and sales titles, and the growth family", () => {
    const growth = job({ title: "Growth Intern", role_family: "growth_gtm" });
    const sales = job({ title: "Sales Intern", role_family: "growth_gtm" });
    const swe = job({ title: "Backend Intern" });
    const found = order([swe, growth, sales], "gtm");
    assert.equal(found.includes(growth.id) && found.includes(sales.id), true);
    assert.equal(found.includes(swe.id), false);
  });
  test("ai finds machine learning and the ai family", () => {
    const ml = job({ title: "Machine Learning Engineer Intern" });
    const family = job({ title: "Research Intern", role_family: "ai" });
    assert.equal(order([ml, family, job()], "ai").length, 2);
  });
  test("the exact word beats a synonym", () => {
    const sdr = job({ title: "SDR Intern", role_family: "growth_gtm" });
    const bdr = job({ title: "BDR Intern", role_family: "growth_gtm" });
    assert.equal(order([bdr, sdr], "sdr")[0], sdr.id);
  });
  test("a phrase in the title beats the same words apart", () => {
    const apart = job({ title: "Content Specialist, AI Tools" });
    const together = job({ title: "AI Content Intern" });
    assert.equal(order([apart, together], "ai content")[0], together.id);
  });
  test("typos and accents", () => {
    const marketing = job({ title: "Marketing Intern" });
    assert.deepEqual(order([marketing, job()], "markting"), [marketing.id]);
    const munich = job({ cities: ["München"] });
    assert.deepEqual(order([munich, job()], "MUNCHEN", ["München"]), [munich.id]);
  });
  test("a missing modifier lands in partial, a missing plain word hides the job", () => {
    const jobs = [job({ title: "Data Analyst", cities: ["Paris"], countries: ["FR"] })];
    const berlin = rankJobs(jobs, parseQuery("data analyst berlin", ["Berlin", "Paris"]));
    assert.equal(berlin.full.length, 0);
    assert.equal(berlin.partial.length, 1);
    const plumber = rankJobs(jobs, parseQuery("data plumber", []));
    assert.equal(plumber.full.length + plumber.partial.length, 0);
  });
  test("one unknown word in a longer search does not empty the list", () => {
    const hit = job({ title: "Software Engineer Intern" });
    const result = rankJobs([hit], parseQuery("software engineer intern zzzqx", ["Berlin"]));
    assert.equal(result.partial.length, 1);
  });
  test("very long searches are capped", () => {
    assert.equal(parseQuery(Array.from({ length: 50 }, (_, i) => `word${i}`).join(" "), []).concepts.length, 8);
  });
  test("stack words match the stack", () => {
    const python = job({ title: "Intern", stack: ["Python", "Kubernetes"] });
    assert.deepEqual(order([python, job()], "kubernetes"), [python.id]);
  });
  test("an exact duration promotes a role and keeps unknown or different durations partial", () => {
    const short = job({ title: "Intern (6 months)", duration_months: 3 });
    const unknown = job({ title: "Intern (6 months)" });
    const exact = job({ title: "Intern", duration_months: 6 });
    const query = parseQuery("intern 6 mois");
    const ranking = rankJobs([short, unknown, exact], query, new Map([[unknown.id, [0, 1]]]));
    assert.deepEqual(ranking.full.map(({ job }) => job.id), [exact.id]);
    assert.deepEqual(ranking.partial.map(({ job }) => job.id), [short.id, unknown.id]);
    assert.equal(ranking.matchedBy[1], 1);
    assert.equal(rankJobs([unknown], parseQuery("6 months")).partial.length, 0);
  });
  test("localized work-mode phrases match the structured mode", () => {
    const remote = job({ title: "Intern", work_mode: "remote" });
    const onsite = job({ title: "Intern", work_mode: "onsite" });
    assert.deepEqual(order([remote, onsite], "stage en présentiel"), [onsite.id]);
    assert.deepEqual(order([onsite, remote], "stage à distance"), [remote.id]);
  });
});

describe("typos in short words", () => {
  test("swapped neighbours are detected", () => {
    assert.equal(isSwap("gmt", "gtm"), true);
    assert.equal(isSwap("gtm", "gtm"), false);
    assert.equal(isSwap("abc", "bca"), false);
  });
  test("short typos: a swap in 3 letters, one slip in 4 with the first letter right", () => {
    assert.equal(shortTypo("sals", "sale"), true);
    assert.equal(shortTypo("dtaa", "data"), true);
    assert.equal(shortTypo("cfo", "cof"), true);
    assert.equal(shortTypo("cat", "car"), false, "3 letters: swaps only");
    assert.equal(shortTypo("dota", "data"), true);
    assert.equal(shortTypo("zata", "data"), false, "first letter wrong");
  });
  test("gmt reads as gtm and aa as ai", () => {
    assert.equal(parseQuery("gmt").concepts[0].alts.some((alt) => alt.words.join(" ") === "go to market"), true);
    assert.equal(parseQuery("aa content").concepts[0].alts.some((alt) => alt.words.join(" ") === "artificial intelligence"), true);
  });
  test("a short word the jobs use is left alone", () => {
    const vocab = new Set(["aa"]);
    assert.equal(parseQuery("aa", [], vocab).concepts[0].alts.some((alt) => alt.words.join(" ") === "artificial intelligence"), false);
  });
  test("a typo in a short word still finds the job, below an exact match", () => {
    const exact = job({ title: "Sales Intern" });
    const typo = job({ title: "Sale Intern" });
    const found = order([typo, exact], "sals");
    assert.equal(found[0], exact.id, "the exact word ranks first");
    assert.equal(found.includes(exact.id) && found.includes(typo.id), true);
  });
});

describe("several cities", () => {
  test("two cities side by side are one OR concept", () => {
    const query = parseQuery("intern berlin munich", ["Berlin", "Munich"]);
    assert.equal(query.concepts.length, 2);
    assert.deepEqual(query.concepts[1].cities, ["berlin", "munich"]);
  });
  test("a job in either city is a full match; another city is not", () => {
    const berlin = job({ title: "Backend Intern", cities: ["Berlin"] });
    const munich = job({ title: "Backend Intern", cities: ["Munich"] });
    const london = job({ title: "Backend Intern", cities: ["London"], countries: ["GB"] });
    const { full, partial } = rankJobs([berlin, munich, london], parseQuery("intern berlin munich", ["Berlin", "Munich", "London"]));
    assert.deepEqual(full.map((r) => r.job.id).sort(), [berlin.id, munich.id].sort());
    assert.deepEqual(partial.map((r) => r.job.id), [london.id]);
  });
});

describe("description scores and closest matches", () => {
  test("a description match counts for a plain word, weaker than a title match", () => {
    const inTitle = job({ title: "Terraform Engineer" });
    const inText = job({ title: "Platform Engineer" });
    const none = job({ title: "Platform Engineer" });
    const query = parseQuery("terraform", ["Berlin"]);
    const { full } = rankJobs([inText, none, inTitle], query, new Map([[inText.id, [0.3]]]));
    assert.deepEqual(full.map((r) => r.job.id), [inTitle.id, inText.id]);
  });
  test("a description never satisfies a place or a level", () => {
    const london = job({ title: "Backend Intern", cities: ["London"], countries: ["GB"] });
    const query = parseQuery("berlin", ["Berlin", "London"]);
    const { full } = rankJobs([london], query, new Map([[london.id, [0.9]]]));
    assert.equal(full.length, 0);
  });
  test("closestJobs lists jobs that fit some words, most words first", () => {
    const both = job({ title: "Backend Engineer" });
    const one = job({ title: "Backend Analyst" });
    const query = parseQuery("backend engineer plumber", []);
    assert.deepEqual(closestJobs([one, both], query).map((r) => r.job.id), [both.id, one.id]);
    assert.deepEqual(closestJobs([one, both], parseQuery("zzzqx", [])), []);
  });
});

test("Dutch internship searches recognize English requirements", () => {
  const match = job({ cities: ["Amsterdam"], languages_required: ["en"] });
  const other = job({ cities: ["Amsterdam"], languages_required: ["nl"] });
  for (const q of ["stage Amsterdam Engels", "stage lopen Amsterdam Engels", "Engelstalig stageplek Amsterdam"]) {
    assert.deepEqual(order([other, match], q, ["Amsterdam"]), [match.id]);
  }
});

test("a classified internship outranks a graduate listing mentioning internship", () => {
  const graduate = job({ title: "Graduated Internship", level: "graduate" });
  const intern = job({ title: "Software Engineering Intern" });
  assert.equal(order([graduate, intern], "prácticas Berlin")[0], intern.id);
});

describe("searches written as a sentence", () => {
  const texts = (q: string) => parseQuery(q, ["Berlin", "Barcelona", "London"]).concepts.map((concept) => concept.text);

  test("words that only hold a sentence together are dropped", () => {
    assert.deepEqual(texts("I speak English and want to work with data in Berlin"), ["English", "data", "Berlin"]);
    assert.deepEqual(texts("internship where I can write Rust"), ["internship", "Rust"]);
    assert.deepEqual(texts("I'd like to work in Berlin on data"), ["Berlin", "data"]);
    assert.deepEqual(texts("quiero trabajar en Barcelona y hablo francés"), ["Barcelona", "francés"]);
  });
  test("a word that names something real always stays", () => {
    assert.deepEqual(texts("quiero trabajar de veterinario en Barcelona"), ["veterinario", "Barcelona"]);
    assert.deepEqual(texts("technical writing internship in London"), ["technical", "writing", "internship", "London"]);
    assert.deepEqual(texts("internship at WORK Microwave in Berlin"), ["internship", "WORK", "Microwave", "Berlin"]);
  });
  test("a short search keeps its words", () => {
    assert.deepEqual(texts("write Rust Berlin"), ["write", "Rust", "Berlin"]);
    assert.deepEqual(texts("social work Berlin"), ["social", "work", "Berlin"]);
  });
  test("social work stays social work, and doesn't turn into software", () => {
    assert.deepEqual(texts("social work internship in London"), ["social", "work", "internship", "London"]);
    assert.deepEqual(texts("trabajo social"), ["trabajo", "social"]);
    assert.deepEqual(texts("trabajo de datos"), ["datos"]);
    const software = job({ title: "Software Engineering Intern", cities: ["London"] });
    const socialWork = job({ title: "Social Work Intern", cities: ["London"] });
    assert.deepEqual(order([software, socialWork], "social work internship London", ["London"]), [socialWork.id]);
  });
  test("a search that says no doesn't turn into a yes", () => {
    const jobs = [job({ title: "German Speaking Sales Intern", cities: ["Berlin"], languages_required: ["de"] })];
    for (const q of ["no hablo alemán trabajo en Berlin", "I can't speak German internship Berlin", "I don’t speak German internship Berlin", "I cannot speak German internship Berlin", "I dont speak German internship Berlin", "I've no German internship Berlin", "trabajo en Berlin sin alemán", "Stelle in Berlin ohne Deutsch"]) {
      assert.deepEqual(order(jobs, q, ["Berlin"]), [], q);
    }
  });
});

test("security, programming and consulting are found in other languages", () => {
  const security = job({ title: "Security Engineer Intern" });
  const software = job({ title: "Software Engineer Intern" });
  const solutions = job({ title: "Solutions Consultant", role_family: "fde_solutions", level: "junior" });
  const jobs = [security, software, solutions];
  for (const q of ["ciberseguridad", "cybersécurité", "IT-Sicherheit", "cybersecurity"]) assert.equal(order(jobs, q)[0], security.id, q);
  for (const q of ["programación", "programmeur", "Programmierung"]) assert.ok(order(jobs, q).includes(software.id), q);
  assert.equal(order(jobs, "consultor de soluciones")[0], solutions.id);
});

test("a graduate programme is found in Spanish", () => {
  const graduate = job({ title: "Orbit Program", level: "graduate", cities: ["Madrid"] });
  const intern = job({ title: "Software Intern", cities: ["Madrid"] });
  assert.equal(order([intern, graduate], "programa de graduados Madrid", ["Madrid"])[0], graduate.id);
});

test("those words are never offered as a correction", () => {
  for (const word of ["gnc", "beca", "programmation"]) assert.ok(!ALIAS_WORDS.includes(word), word);
  assert.ok(ALIAS_WORDS.includes("gtm"));
});

test("a search close to one of those words keeps its own meaning", () => {
  const flight = job({ title: "Flight Control Intern" });
  const software = job({ title: "Software Engineer Intern" });
  const jobs = [flight, software];
  for (const [q, first] of [["AI security internship", "AI"], ["KI Sicherheit Praktikum", "KI"]]) {
    assert.equal(parseQuery(q, []).concepts[0].text, first, q);
  }
  for (const q of ["programmatic advertising internship", "gcc internship", "beta internship"]) assert.deepEqual(order(jobs, q), [], q);
});
