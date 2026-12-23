# Status

Source of truth for where the build is. Updated by `wrap-up`.

**Last updated:** 23 Dec 2026
**Name and address (19 Dec):** the product is RoleSnipe, live at https://rolesnipe.vercel.app (old address redirects). Repo renamed to `juan-dm/rolesnipe`. Search Console: verified and `/sitemap.xml` submitted (Juan, 19 Dec).
**Current step:** launch, following Juan's order under "Next action". The release check and measuring use are done and live (23 Dec). Steps 1–6 are done and live. Step 7 (accounts) is live; its last items are in "Before announcing it". Step 8 (match agent) is parked until after launch (Juan, 21 Dec).
**Gemini is off for good** (terms, docs/privacy-launch.md). New jobs get their details from local rules, through the hourly `classify` schedule.

## Done
The day-by-day history is in [build-log.md](build-log.md). Search it when you need a detail; don't read it whole.

## Known gaps
- **Local rules score below the AI they replace** (test: level 85%, role family 81%, languages 49%). They leave gaps rather than claim wrong things. Until the AI is back, `classify` misses jobs whose level is only clear from the text.
- **Description search** can time out on its first try and falls back to titles (what-broke.md, 23 Dec). It is the only current error in the live logs: 4 times between 16:28 and 17:18 UTC on 23 Dec. To fix before marketing (Next action, 3).
- **Weekly active users** can't come from anonymous PostHog counts. `npm run metrics` counts first saves and people back to save in a later week instead, from `saved_jobs`. Removed saves and deleted accounts leave no trace, so they are minimums.
- **Search benchmark:** the fresh 20-query set scored 58.8% recall@10 using frozen titles and fields. Seven of the 17 answerable queries missed their relevant jobs. All three no-match queries returned zero. Keep the results as the first-run baseline and use separate examples to improve search.
- **Role family on test: 87% (108/124), target 90%** (3 listings short). v3 was tuned on dev; dev2 (94%) didn't show the other vs growth_gtm boundary that causes 7 of the 16 test misses. Not fixed, not hidden: the README says so. Retest with the 250-listing sample in Aug–Sep 2027.

## Next action
Order set by Juan on 23 Dec. One at a time, top first.
1. **Signup benefit:** built on branch `signup-benefit`, waiting for Juan to try the preview and say yes. After the merge, sign in once on the live site from a Save and check that the job is there. `npm run metrics` shows how many see the panel and how many continue.
2. **AI extraction on Cloudflare Workers AI (Llama 3.3 70B):** check that the free quota covers a day's new jobs, score it on dev and dev2 against v3 and the local rules, and switch only if it beats the local rules. Needs the Cloudflare token, steps below.
3. **Fix the description search timeouts**, any time before marketing (Juan, 23 Dec). New visitors type words nobody has searched lately, which is when it times out and finds fewer jobs. Likely cause and evidence: what-broke.md, 23 Dec. The fix probably changes the database function, so it needs a migration and Juan's yes. Done when a set of fresh searches on the live site gives no timeout in the logs.
4. **Marketing:** the launch push, see "Before announcing it". `npm run metrics` gives the weekly numbers.

**Cloudflare token (Juan):**
1. Go to https://dash.cloudflare.com/sign-up and make a free account (needed: Workers AI runs under an account; no card is required for the free plan).
2. In the dashboard sidebar open **AI → Workers AI**, press **Use REST API**. Why: this page shows your **Account ID** and starts the token form.
3. Press **Create a Workers AI API token**, keep the "Workers AI" permission only, create it, copy the token once. Why: the token is the key our server uses; least permissions means a leak can't touch anything else.
4. Put both in `.env.local` as `CLOUDFLARE_ACCOUNT_ID=` and `CLOUDFLARE_API_TOKEN=` and add the two names (no values) to `.env.example`. Never commit `.env.local`. For production, add them in Vercel project settings too.
The same token serves step 8, the match agent, which is parked until after launch (Juan, 21 Dec). Plan and limits: decisions.md, 20 Dec.

Later:
- Step 7: digest by email and the domain, at launch.
- Step 6 "Done when" is pages indexed: check Search Console's Pages report.
- Aug–Sep 2027, when internships are posted:
   - Re-check Workday: decisions.md lists the three checks to do before building a reader.
   - Grow the company list again. Batch 3b (UK) sources: Octopus Ventures (179 companies), MMC (82), JamJar (67), Accel. The batch 3 scripts are in `private/batch3-scripts/`.
   - Two [Check]s by hand: Booking.com's public jobs system (open any job's Apply link) and Bloomberg's Avature site.

## Blocking
- Nothing.

## Before announcing it
The site is already indexable (19 Dec), so "going public" here means the launch push: announcing it, the digest. Remove lines when done.
- [ ] **Description search timeouts** fixed (Next action, 3).
- [ ] **Privacy** (docs/privacy-launch.md, "Before promotion"): someone checks the data-request inbox daily (`npm run health` shows if any are waiting); decide on a public contact address (`PRIVACY_CONTACT_EMAIL` on Vercel).
- [ ] Weekly email digest, and the domain (rolesnipe.vercel.app until then).
- [ ] Search volumes for Germany, France, Netherlands (WordStream).
- [ ] Search Console: check the Pages report for indexed pages (step 6 "Done when").
- [ ] Role family 87% on test (target 90%): stays disclosed in the README.
- [ ] Step 8 (parked): Cloudflare token, then build; `/privacy` must not claim EU-only processing; "Built with Llama" on the match page.
