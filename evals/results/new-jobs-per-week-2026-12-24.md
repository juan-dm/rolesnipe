# How many new matching jobs does a person get each week? (24 December 2026)

**Result:** too few for a weekly email today. For 12 typical profiles over four weeks, 17 of the 48 weeks had no new matching job at all, and only 11 had three or more. Someone who looks for software jobs in the UK would have had one new job in a month.

**Suggestion:** don't start a weekly email yet. When it starts, send it only when there's something in it (see "An empty week").

## The table

New early-career jobs that match each profile, by the week the company posted them.

| Profile | 26 Nov to 2 Dec | 3 to 9 Dec | 10 to 16 Dec | 17 to 23 Dec | Four weeks | Four weeks, with what's waiting |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| UK, English, software | 0 | 1 | 0 | 0 | 1 | 4 |
| UK, English, data and AI | 1 | 0 | 0 | 0 | 1 | 1 |
| UK, English, sales and marketing | 1 | 0 | 0 | 0 | 1 | 7 |
| Germany, German and English, software | 1 | 0 | 2 | 4 | 7 | 4 |
| Germany, English only, any tech | 3 | 0 | 2 | 4 | 9 | 12 |
| France, French and English, any tech | 0 | 2 | 0 | 1 | 3 | 8 |
| France, French and English, sales and marketing | 2 | 4 | 2 | 3 | 11 | 10 |
| Spain, Spanish and English, any tech | 3 | 0 | 2 | 1 | 6 | 8 |
| Netherlands, English only, any tech | 0 | 0 | 0 | 1 | 1 | 1 |
| All five countries, English only, software | 1 | 2 | 2 | 4 | 9 | 9 |
| All five countries, English and Spanish, AI, product and solutions | 5 | 1 | 2 | 2 | 10 | 17 |
| All five countries, English only, any tech | 7 | 3 | 2 | 7 | 19 | 29 |

"Any tech" is the five core tech groups: software, data, AI, product, and solutions or forward deployed engineering.

**With what's waiting** counts the same weeks as if three things were already live: the 43 companies of #15, the rule that reads years of experience (#21) and the fix for jobs abroad (#22). It would leave 12 empty weeks of 48, and 18 weeks with three jobs or more. Better, but one person in one country and one field still gets between one job in the four weeks and two or three a week.

Batch 5 (#28, 89 more companies) was found after this count and isn't in it. It should raise these numbers, so count again once it is live.

Across the whole site, 28 core tech jobs were posted in the four weeks, from 15 companies: 7, 5, 7 and 9 a week.

## An empty week

1. **Send nothing.** An email that says "nothing new" teaches people to ignore the next one.
2. **Add the weeks up.** With one or two new jobs, wait. Send when there are three, or after two weeks if there is at least one.
3. **Offer to widen, once.** After four quiet weeks, one line: "Nothing new in the UK. Three software jobs in Germany ask only for English. Show those too?"
4. **Say it at the start.** "We write when there are new jobs for you, once a week at most."

**When to look again:** when most profiles reach three new jobs a week. The counts for one country are the ones to watch, because "all five countries" hides the empty weeks.

## How it was counted

- Reading only, on the live database, at about 2:10 on 24 December. The last column comes from the public job boards read the same night, counted with the local rules.
- The match is the site's own (`lib/account/new-for-you.ts`): the job is in one of the person's countries and in one of their fields, and doesn't ask for a language they lack or another graduation year. A posting that doesn't state its language or year still counts, so some of these jobs won't fit.
- The week is the one in which the company posted the job. RoleSnipe started reading boards on 16 December, so "first seen" can't answer this yet.

What it can't tell:

- Jobs posted after 26 November and closed before 16 December are missing. The first three weeks are a little low.
- December is a quiet month for hiring. January should be better, and this is worth counting again then.
- The last two columns don't use the same reader. The live site still has answers from the AI that is now off, which found more details. That's why two profiles go down.
- The 12 profiles are made up, not taken from visitors.
