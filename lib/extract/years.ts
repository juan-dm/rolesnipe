/**
 * How many years of experience a description asks for: "1–3 years of experience",
 * "mindestens 2 Jahre Berufserfahrung", "au moins un an d'expérience".
 * Used by lib/extract/local.ts for titles that don't give the level.
 */

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  ein: 1, eine: 1, einem: 1, einen: 1, zwei: 2, drei: 3, vier: 4, funf: 5,
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  een: 1, twee: 2, drie: 3, vijf: 5,
};
const NUMBER = `(\\d{1,2}|${Object.keys(WORDS).join("|")})`;
const YEARS = "(?:years?|yrs?|jahre?n?|ans?|anos?|jaar|jaren)";
// "3 years", "3+ years", "3 or more years", "1-3 years", "1 to 3+ years", "2 bis 4 Jahre", "1 à 3 ans", "between 1 and 3 years".
// Not after a digit, a dot or a comma ("1.5 years", "2,000 years").
const OR_MORE = "or more|or over|plus|oder mehr|ou plus|o mas|of meer";
const AMOUNT = new RegExp(
  `(?<![\\w.,])${NUMBER} ?\\+? ?(?:(?:-|/|to|or|and|bis|oder|und|a|ou|et|o|y|tot|of|en) ?${NUMBER} ?\\+? ?)?(?:(?:${OR_MORE}) )?(?:full |volle )?${YEARS}\\b`, "g");

const AND_UP = new RegExp(`\\+|${OR_MORE}`);

// What makes a line a requirement: it speaks of experience, or it opens with the
// years ("1 to 2 years in a client-facing role"), or says "3+ years", "3 or more years" or "at least 3 years".
const EXPERIENCE = /experience|experiencia|erfahrung|ervaring|\bprior\b|track record/;
const OPENS_LINE = /^[^\p{L}\d]*(?:you have |(?:approx|circa|ca)\.? |between )?$/u;
const AT_LEAST = /\b(?:at least|min|minimum|minimum of|mind|mindestens|au moins|minimum de|al menos|minimo|minstens)[.:]? ?$/;
// Low years that aren't about the person's experience: perks ("after one year"),
// contracts ("auf 1 Jahr befristet"), studies, the company's own age, or years on top
// of a professional qualification that takes years itself.
const SOMETHING_ELSE = /\b(?:our|we have|founded|founders?|befristet|after|nach|apres|university|enrolled|studies|studium|contract|vertrag|post qualification|post-qualification|qualified accountant)\b/;

/** Lower case, no accents, and one kind of dash. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[‐-―−]/g, "-").replace(/[ \t\u00a0]+/g, " ");

const value = (word: string) => WORDS[word] ?? Number(word);

/**
 * The fewest years a person needs, or null if the text doesn't say. A range counts
 * from its lower end ("1–3 years" is 1). When several lines ask for years, the
 * highest one decides: "1+ years of Python, 5+ years in software" is 5.
 */
export function yearsAsked(description: string | null | undefined): number | null {
  let asked: number | null = null;
  // A full stop only ends a line before a space, so "1.5 years" stays whole.
  for (const line of plain(description ?? "").split(/\n|[.!?;] |•|·/)) {
    const aboutExperience = EXPERIENCE.test(line), aboutSomethingElse = SOMETHING_ELSE.test(line);
    for (const match of line.matchAll(AMOUNT)) {
      const before = line.slice(0, match.index);
      if (!aboutExperience && !AND_UP.test(match[0]) && !OPENS_LINE.test(before) && !AT_LEAST.test(before)) continue;
      const years = value(match[1]);
      // Only low years can show a job, so only those have to be beyond doubt.
      if (years < 2 && aboutSomethingElse) continue;
      asked = Math.max(asked ?? 0, years);
    }
  }
  return asked;
}
