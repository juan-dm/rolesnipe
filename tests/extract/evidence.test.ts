// Tests for the check on a model's answers (lib/extract/evidence.ts), with made-up
// sentences, and the freeze on what Llama is scored with. Run: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { keepSupported, mentionsWorkRights, namesLanguage } from "../../lib/extract/evidence";
import { createCloudflareLlm } from "../../lib/extract/llm-cloudflare";
import { loadPrompt } from "../../lib/extract/prompts";

describe("a required language stays only if the listing names it", () => {
  for (const [text, code] of [
    ["Fluent English and German are required", "de"],
    ["Fließende Deutsch- und Englischkenntnisse", "en"],
    ["Du sprichst verhandlungssicheres Business-Englisch", "en"],
    ["Maîtrise de l'anglais, langue française maternelle", "fr"],
    ["Vous parlez allemand couramment", "de"],
    ["Nivel alto de inglés y español", "es"],
    ["Castellano nativo", "es"],
    ["Goede beheersing van de Nederlandse en Engelse taal", "nl"],
    ["Dutch-speaking editor", "nl"],
    ["Italian (C1)", "it"],
    ["our working language is English", "en"],
    ["Junior Sales, German speaking", "de"],
    ["Holandés nativo", "nl"],
    ["Profil francophone", "fr"],
    ["Sehr gute Holländisch-Kenntnisse", "nl"],
    ["You build applications. English is our working language.", "en"],
    ["Send your CV in English. You speak fluent English.", "en"],
  ]) test(`kept: ${code} in "${text}"`, () => assert.ok(namesLanguage(text, code)));

  for (const [text, code] of [
    ["Native-level language skills in region", "es"],
    ["Our offices in Germany and Deutschland", "de"],
    ["Oficinas en Alemania", "de"],
    ["Please submit your CV/resume in English.", "en"],
    ["Apply with your cover letter in German or English", "en"],
    ["We only read CVs in English", "en"],
    ["We accept applications in English", "en"],
    ["Bitte sende deine Bewerbung auf Deutsch", "de"],
    ["Envoyez votre CV en anglais", "en"],
    ["Fluent English", "english"],
  ]) test(`dropped: ${code} in "${text}"`, () => assert.ok(!namesLanguage(text, code)));
});

describe("a visa answer stays only if the listing talks about the right to work", () => {
  for (const text of [
    // Prompt v3's and the labelling guide's own examples.
    "We are unable to sponsor", "The company sponsors visas", "Open to candidates who need sponsorship", "You must be eligible to work in the UK",
    "We can’t sponsor at this time", "We do not sponsor for this role", "A valid residence permit", "Wir helfen beim Arbeitsvisum", "Visaunterstützung",
    "We offer visa sponsorship", "You must have the right to work in the UK", "We can sponsor candidates from abroad", "EU work permit required",
    "Eine gültige Arbeitserlaubnis", "Titre de séjour valide", "Permiso de trabajo en España", "Een geldige werkvergunning",
  ]) test(`kept: "${text}"`, () => assert.ok(mentionsWorkRights(text)));
  for (const text of ["We sponsor three student racing teams", "Relocation support of up to €2,500", "Provisional start date in May"])
    test(`dropped: "${text}"`, () => assert.ok(!mentionsWorkRights(text)));
});

test("the check only removes: unsupported answers become 'not stated', the rest is untouched", () => {
  const answer = { level: "intern", languages_required: ["en", "fr"], visa_sponsorship: "yes" };
  assert.deepEqual(keepSupported(answer, "Fluent English"), { level: "intern", languages_required: ["en"], visa_sponsorship: "not_stated" });
  assert.deepEqual(keepSupported(answer, "Fluent English and French. Visa sponsorship available."), answer);
  // A failed read has no visa answer, and stays that way.
  assert.equal(keepSupported({ languages_required: [], visa_sponsorship: null }, "Fluent English").visa_sponsorship, null);
});

/**
 * Frozen on 23 Dec 2026, before Llama read dev2, so its scores can't be tuned to
 * the answers. If this fails, put the file back. A change means a new version,
 * chosen on dev only (docs/decisions.md, 23 Dec 2026).
 */
describe("frozen: what Llama is scored with", () => {
  const hash = (text: string) => createHash("sha256").update(text.replaceAll("\r\n", "\n")).digest("hex");

  test("the check", () => {
    assert.equal(hash(readFileSync("lib/extract/evidence.ts", "utf8")), "9252bea697abdf597a56bb9530f64c1bb688f2022acdda019dfd94f36c9c8c7e");
  });

  test("the request: model, instructions, schema and settings", async () => {
    let sent = "";
    const llm = createCloudflareLlm({
      accountId: "acc", apiToken: "token",
      fetch: (async (url: string, init: RequestInit) => {
        sent = `${url}\n${init.body}`;
        return new Response(JSON.stringify({ result: { response: "{}" } }));
      }) as typeof fetch,
    });
    const prompt = loadPrompt("v3");
    await llm.generateJson({ system: prompt.instructions, user: "listing", jsonSchema: prompt.jsonSchema });
    assert.equal(hash(sent), "30b92e859410aebf38a7989621052cb4f2ce0af4d2712335a3f0e11571d0dbc2");
  });
});
