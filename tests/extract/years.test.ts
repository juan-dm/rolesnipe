import assert from "node:assert/strict";
import { test } from "node:test";
import { yearsAsked } from "../../lib/extract/years";

const check = (cases: [string, number | null][]) => { for (const [text, years] of cases) assert.equal(yearsAsked(text), years, text); };

test("years of experience in the five languages", () => check([
  ["1-3 years of experience in data", 1], ["You have 3+ years of experience", 3], ["At least one year of previous industry experience", 1],
  ["Mind. 1 Jahr Erfahrung im Kundenservice", 1], ["mindestens zwei Jahre Berufserfahrung", 2], ["1 bis 3 Jahre im B2B-Vertrieb, Erfahrung mit CRM", 1],
  ["Au moins un an d'expérience", 1], ["1 à 2 ans d’expérience", 1], ["Experiencia previa de al menos 1 año", 1], ["entre 2 y 4 años de experiencia", 2],
  ["Minimaal 1 jaar werkervaring", 1], ["0-5 jaar werkervaring", 0],
]));

test("a line that opens with the years, or says at least, is a requirement too", () => check([
  ["- 1–2 years in a customer-facing role", 1], ["• 1 to 4 years in SaaS", 1], ["Minimum 2 years in a similar role", 2], ["5+ years building software", 5],
]));

test("the highest requirement decides, a range counts from its lower end", () => check([
  ["5 or more years of engineering experience, including 1 year with Go", 5], ["1 or more years with React and 5 or more years building web applications", 5], ["zwei oder mehr Jahre Erfahrung", 2], ["1+ years of Python\n5+ years in software engineering", 5], ["Between 1 and 3 years of experience", 1], ["1.5 years of experience", null],
]));

test("other years aren't a requirement", () => check([
  ["We have been growing for 1 year and our experience shows", null], ["Your data is kept for up to 2 years", null], ["Budget: 1.500 EUR pro Jahr", null],
  ["Sabbatical after 1 year, a great experience", null], ["Auf 1 Jahr befristet, erste Erfahrung willkommen", null], ["Over 2,000 years of combined experience", null],
  ["Qualified accountant with 1–2 years of post-qualification experience", null], ["", null], ["No numbers here", null],
]));
