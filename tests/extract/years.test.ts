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

test("a high number is read however it's written, so a senior job doesn't pass for a junior one", () => check([
  ["Vous avez au moins cinq années d'expérience, dont un an en management.", 5], ["Mindestens sechs Jahre Erfahrung, davon ein Jahr in der Teamleitung", 6],
  ["Al menos seis años de experiencia, uno o más años con React", 6], ["Minstens zes jaar ervaring, waarvan een jaar met React", 6],
  ["You bring 5 years or more building dashboards.\n1+ years with Python", 5], ["5 ans ou plus dans un poste similaire\n1+ an de React", 5],
]));

test("ages and commitments aren't experience", () => check([
  ["You must be at least 18 years old", null], ["Du bist mindestens 18 Jahre alt", null], ["Tener al menos 18 años de edad", null], ["Minimum 18 years of age", null],
  ["You can commit to one or more years in the role", null], ["We ask for a commitment of 1 or more years", null], ["You can stay with us for one or more years", null],
]));

test("a low number isn't sure when other years in the text can't be read", () => check([
  ["5 (five) years of experience, including one year in Go", null], ["At least eleven years of experience, one year in management", null],
  ["5-plus years of experience, including 1 year with dbt", null], ["5-jährige Berufserfahrung, davon 1 Jahr in Führung", null],
  ["Several years of experience, at least 1 year with SQL", null], ["Plusieurs années d'expérience, dont 1 an en management", null],
  ["Mehrjährige Erfahrung, mind. 1 Jahr mit SAP", null], ["5,5 Jahre Erfahrung, 1 Jahr Go", null], ["5+ YOE of experience; 1+ years of Go", null],
  ["At least 24 months of experience in sales, including 1 year in a team lead role", null], ["12 months of placement, 1 year of experience", 1],
  ["Contrat d'un an renouvelable, expérience en vente souhaitée", null], ["1 year FTC, some experience is a plus", null], ["- 1 year fully paid parental leave", null],
  ["1 year maternity cover with experience in tax", null], ["Within 1 year you will gain experience in tax", null],
]));
