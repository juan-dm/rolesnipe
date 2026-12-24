# RoleSnipe

[![checks](https://github.com/juan-dm/rolesnipe/actions/workflows/checks.yml/badge.svg)](https://github.com/juan-dm/rolesnipe/actions/workflows/checks.yml)

**Internships, graduate and junior tech jobs in the UK, Spain, Germany, France and the Netherlands, with who can apply worked out for each one.** Live at [rolesnipe.vercel.app](https://rolesnipe.vercel.app).

![Searching for a software internship in London: a list of roles beside the details of one, with its graduation year, languages and visa rules](docs/images/search.png)

Most job sites make you open each listing to learn that it wants fluent German or a 2026 graduate. RoleSnipe reads that from the listing and shows it on the card. When a listing doesn't say, the site says "not stated" instead of guessing.

## What you can do

- Search in plain words, such as "data internship in Berlin", in several languages and with typos.
- Filter by level, graduation year, languages, visa sponsorship, city, country and deadline.
- Give your study year and languages, and see which roles you can apply to.
- Sign in with Google to save roles and track your applications.

You apply on the company's own site. RoleSnipe never applies for you.

## How it works

1. **Read the job boards.** Every 30 minutes a scheduled job reads some of the companies' public job feeds, so each one is read about once a day. It reads seven systems: Greenhouse, Lever, Ashby, Workable, Personio, Recruitee and Teamtailor. It spaces out its requests, says who it is, and leaves out sites whose rules forbid it.
2. **Keep what changed.** New jobs are added, changed ones updated, and ones that disappear are closed.
3. **Work out who can apply.** Every hour, rules written in code read the new listings and fill in the level, role, cities, languages, visa and deadline. An AI model did this until 22 December 2026. It was turned off because its terms don't fit this use.
4. **Show them.** The pages come from a copy of the job list kept in memory. Search ranks titles first, then the other fields, then words inside the descriptions.

It's built with Next.js and TypeScript on Vercel, with a Postgres database on Supabase, and runs on free plans.

| Folder | What's in it |
| --- | --- |
| [`app/`](app) | The pages and the scheduled jobs |
| [`lib/crawler/`](lib/crawler) | One reader for each job system |
| [`lib/extract/local.ts`](lib/extract/local.ts) | The rules that read a listing |
| [`lib/public/`](lib/public) | Search, filters and "can I apply?" |
| [`supabase/migrations/`](supabase/migrations) | Every database change, in order |
| [`evals/`](evals) | The marked listings and searches used for scoring |
| [`data/companies.csv`](data/companies.csv) | The companies, and where each one posts its jobs |

## How well it reads jobs

Scored on 124 listings kept apart for testing. A field counts only when the whole answer matches.

| Field | Rules, used today | AI, turned off |
| --- | --- | --- |
| Level | 90% | 95% |
| Role | 81% | 87% |
| Cities | 77% | 98% |
| Languages required | 49% | 95% |
| Visa sponsorship | 88% | 100% |

The rules are a stopgap, and languages are their weakest field. They usually miss by leaving a field empty, so the site says "not stated" more often than it should. The right answers were written by an AI model from a [written guide](evals/labelling-guide.md), and nobody has checked these 124 by hand.

**Search** found a good match in the first ten results for 11 of 17 new searches that had one.

All the tables, the misses and the limits of these numbers: [`evals/README.md`](evals/README.md).

## What's missing

- **A better reader.** Another AI model, with terms that allow this use, is being tested against the rules.
- **Companies.** Many large employers use job systems that RoleSnipe doesn't read yet, such as Workday.
- **Some early-career jobs.** A job with a plain title is missed when only its description says "1–2 years of experience".

What comes next is in the [roadmap](docs/roadmap.md), and why things are the way they are is in the [decisions](docs/decisions.md).

## Run it on your computer

You need Node.js 24 and a Supabase project of your own.

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase values
npm run dev                  # then open http://localhost:3000
```

`npm run check` runs the tests, the linter and the type check. They need no keys. The database's structure is in `supabase/migrations/`.

## Credits

Some of the job board addresses in [`data/companies.csv`](data/companies.csv) come from [europe-tech-internships-2027](https://github.com/wiks-sq/europe-tech-internships-2027) by wiks-sq, shared under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We took only the board addresses and checked each one. Their rows name the list in the `source` column. Every job comes from the company's own feed.
