# Status

Source of truth for where the build is. Updated by `/wrap-up` at the end of every session.

**Last updated:** 23 Dec 2026
**Name and address (19 Dec):** the product is RoleSnipe, live at https://rolesnipe.vercel.app (old address redirects). Repo renamed to `juan-dm/rolesnipe`. Search Console: verified and `/sitemap.xml` submitted (Juan, 19 Dec).
**Current step:** launch. Branch `ui-second-pass` (UI second pass, search, Codex's work up to `db14188`, and the 23 Dec fixes) is ready and pushed; it reaches `main`, and so the live site, only when Juan says yes. Steps 1–6 are done and live. Step 7 (accounts) is live; its last items are in "Before going public". Step 8 (match agent) is parked until after launch (Juan, 21 Dec).
**Gemini is off for good** (terms, docs/privacy-launch.md). New jobs get their details from local rules once this branch is live; until then no new job appears on the site.

## Done
The day-by-day history is in [build-log.md](build-log.md). Search it when you need a detail; don't read it whole.

## Known gaps
- **Local rules score below the AI they replace** (test: level 85%, role family 81%, languages 49%). They leave gaps rather than claim wrong things. Until the AI is back, `classify` misses jobs whose level is only clear from the text.
- **Description search** can time out on its first try and falls back to titles (what-broke.md, 23 Dec).
- **Weekly active users and retention** can't come from anonymous PostHog counts; step 7's "Done when" needs another source or a new target (Juan decides).
- **Search benchmark:** the fresh 20-query set scored 58.8% recall@10 using frozen titles and fields. Seven of the 17 answerable queries missed their relevant jobs. All three no-match queries returned zero. Keep the results as the first-run baseline and use separate examples to improve search.
- **Role family on test: 87% (108/124), target 90%** (3 listings short). v3 was tuned on dev; dev2 (94%) didn't show the other vs growth_gtm boundary that causes 7 of the 16 test misses. Not fixed, not hidden: the README says so. Retest with the 250-listing sample in Aug–Sep 2027.
- **Job 6014** is fixed by v3 (read on 19 Dec with the start date cut to `YYYY-MM`); it counted as a gap under v2 only.

## Next action
1. **Juan reviews the `ui-second-pass` preview and says yes or no to merging it to `main`.** Preview (Vercel login): https://rolesnipe-git-ui-second-pass-jundm-rgbs-projects.vercel.app/
2. After the merge: check that `classify` runs (hourly at :20 UTC), new jobs appear, `extract` stays off, and PostHog receives page views.
3. Then AI extraction on Cloudflare Workers AI (Llama 3.3 70B): check that the free quota covers a day's new jobs, score it on dev and dev2 against v3 and the local rules, and switch only if it beats the local rules. Needs the Cloudflare token, steps 1–4 below.

**Step 8 is parked until after launch (Juan, 21 Dec).** When resumed, Juan makes the Cloudflare token first. Click-by-click, with why:
1. Go to https://dash.cloudflare.com/sign-up and make a free account (needed: Workers AI runs under an account; no card is required for the free plan).
2. In the dashboard sidebar open **AI → Workers AI**, press **Use REST API**. Why: this page shows your **Account ID** and starts the token form.
3. Press **Create a Workers AI API token**, keep the "Workers AI" permission only, create it, copy the token once. Why: the token is the key our server uses; least permissions means a leak can't touch anything else.
4. Put both in `.env.local` as `CLOUDFLARE_ACCOUNT_ID=` and `CLOUDFLARE_API_TOKEN=` and add the two names (no values) to `.env.example`. Never commit `.env.local`. For production, add them in Vercel project settings too.
Then I build the match agent: tools over the public jobs view, per-user metering and daily caps, a match eval set, "Built with Llama" and `/privacy` text. Free allowance is about a few dozen matches a day across all users (decisions.md); more means paying, which is Juan's call.

Later:
- Step 7: digest by email and the domain, at launch.
- Step 6 "Done when" is pages indexed: check Search Console's Pages report.
- Step 3: watch `boards_failed` for the 8 newer boards in `/back-to-work`.
- Aug–Sep 2027, when internships are posted:
   - Re-check Workday: decisions.md lists the three checks to do before building a reader.
   - Grow the company list again. Batch 3b (UK) sources: Octopus Ventures (179 companies), MMC (82), JamJar (67), Accel. The batch 3 scripts are in `private/batch3-scripts/`.
   - Two [Check]s by hand: Booking.com's public jobs system (open any job's Apply link) and Bloomberg's Avature site.

## For the README
- **Eval labels:** made by Claude (5 subagents, blind to the model's answers). Where Claude and prompt v2 disagree (27 fields in the dev set), plus job 6014's 7 fields where v2 failed, and 20 spot-check fields: 54 questions. Juan answered 10 by hand; a second blind Claude pass settled the other 44, and a separate Claude chat re-checked the 10 hardest of those (it changed 1). Mistakes both models share aren't caught, except by the spot check.
- **Spot check:** 20 fields where Claude and v2 agree, labelled blind by the second Claude pass: 0 were wrong (Juan labelled 1 of them himself, and agreed). The second pass is Claude too, so it can share the labeller's mistakes: this shows Claude agrees with itself, not that the shared answers are right.
- **Test set labels (124):** made the same way, with no hand check at all. 12 Claude subagents labelled blind; a second blind Claude pass (2 subagents) settled the 68 fields where Claude and v2 disagree (Claude won 65) and labelled 20 agreed fields blind (0 shared mistakes). Every test label and every settled disagreement is Claude's, so the test score measures agreement with Claude's reading of the guide.
- **README baseline:** v2 on test, `evals/results/v2-test.md`. Show per-language and per-country scores only with their counts; GB (18), ES (15), NL (11) and French (14) are under 20 listings, too small to compare.

## Blocking
- Nothing.

## Before going public (checklist, 21 Dec)
The site is already indexable (19 Dec), so "going public" here means the launch push: announcing it, the digest, the UI first pass reaching `main`. Tick when done.
- [ ] **UI second pass** (branch `ui-second-pass`, includes the first pass): Juan reviews the preview, then OKs the merge to `main` (pushing `main` deploys it to the live, indexable site).
- [ ] **Privacy** (docs/privacy-launch.md, "Before promotion"): someone checks the data-request inbox daily; decide on a public contact address (`PRIVACY_CONTACT_EMAIL` on Vercel).
- [x] **"N people saved this"**: migration `20261221120000_saved_counts.sql` applied to production on 21 Dec (Juan's condition: only if counts show at 3+ and never expose who saved; both tested, `npm run saved-counts-check` 19/19, `rls-check` 25/25). The line only appears once a job has 3 savers, and only in the UI on `ui-second-pass`, which is not merged.
- [x] Two-Google-account browser test: passed on production on 22 Dec (each account saw only its own saved job). `npm run rls-check` 29/29 on 23 Dec.
- [ ] Weekly email digest, and the domain (rolesnipe.vercel.app until then).
- [ ] Search volumes for Germany, France, Netherlands (WordStream).
- [ ] Search Console: check the Pages report for indexed pages (step 6 "Done when").
- [ ] Role family 87% on test (target 90%): stays disclosed in the README.
- [ ] Step 8 (parked): Cloudflare token, then build; `/privacy` must not claim EU-only processing; "Built with Llama" on the match page.

## Before step 6
- Domain: not now. Build on `job-radar-beryl-three.vercel.app` (Juan's call, 19 Dec); buy one later.
- Search volumes for Germany, France and the Netherlands: still to check (WordStream).
- Every page is `noindex` and `robots.txt` blocks crawlers until Juan says "go public".
