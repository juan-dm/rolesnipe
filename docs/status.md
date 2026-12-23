# Status

Source of truth for where the build is. Updated by `wrap-up`.

**Last updated:** 23 Dec 2026
**Name and address (19 Dec):** the product is RoleSnipe, live at https://rolesnipe.vercel.app (old address redirects). Repo renamed to `juan-dm/rolesnipe`. Search Console: verified and `/sitemap.xml` submitted (Juan, 19 Dec).
**Current step:** phase A of [roadmap.md](roadmap.md): more tech jobs, read correctly, before the launch push. The release check, measuring use and the signup benefit are done and live (23 Dec). Steps 1–6 are done and live. Step 7 (accounts) is live; its last items are in "Before announcing it". Step 8 (match agent) is parked until after launch (Juan, 21 Dec).
**Gemini is off for good** (terms, docs/privacy-launch.md). New jobs get their details from local rules, through the hourly `classify` schedule.

## Done
The day-by-day history is in [build-log.md](build-log.md). Search it when you need a detail; don't read it whole.

## Known gaps
- **Local rules score below the AI they replace** (test: level 85%, role family 81%, languages 49%). They leave gaps rather than claim wrong things. Until the AI is back, `classify` misses jobs whose level is only clear from the text.
- **Description search** can time out on its first try and falls back to titles (what-broke.md, 23 Dec). It is the only current error in the live logs: 4 times between 16:28 and 17:18 UTC on 23 Dec. To fix before the launch push (roadmap, A15 and A16).
- **Weekly active users** can't come from anonymous PostHog counts. `npm run metrics` counts first saves and people back to save in a later week instead, from `saved_jobs`. Removed saves and deleted accounts leave no trace, so they are minimums.
- **Search benchmark:** the fresh 20-query set scored 58.8% recall@10 using frozen titles and fields. Seven of the 17 answerable queries missed their relevant jobs. All three no-match queries returned zero. Keep the results as the first-run baseline and use separate examples to improve search.
- **Role family on test: 87% (108/124), target 90%** (3 listings short). v3 was tuned on dev; dev2 (94%) didn't show the other vs growth_gtm boundary that causes 7 of the 16 test misses. Not fixed, not hidden: the README says so. Retest with the 250-listing sample in Aug–Sep 2027.

## Next action
[roadmap.md](roadmap.md) has the order now: "This week" first, then the current phase. Juan set it on 23 December, and it replaces the list that was here. More tech jobs and AI extraction come before the launch push.

The Cloudflare account ID and token are in `.env.local` on the Mac (23 Dec). They go into Vercel's production settings only when the AI is turned on (roadmap, A7).

**In progress, A2 and A3 (draft pull request #3):** the Cloudflare connection works and Llama 3.3 70B is scored on dev. The scores, the pass rule and what is frozen are in `evals/results/cloudflare-comparison.md` on that branch. Nothing is switched on.
- **Next:** Juan starts dev2 on 24 December. In a worktree of that branch, copy `listings.jsonl` and `answers-*.jsonl` from `~/job-radar/evals/data/` if they're missing, then `npm run cloudflare-eval -- --split dev2` (about 6,500 of the day's 10,000 free neurons, one minute) and `python3 evals/verdict.py --split dev2`, which says PASS or FAIL. Change neither the prompt nor the check first.
- **Then:** score both versions into `evals/results/` (`score.py --prompt llama-3.3-70b-v3` and `llama-3.3-70b-v3-checked`), fill in the dev2 table and show Juan. PASS means A4 can start on a later day.
- **Waiting for Juan:** pull request #4, the same pass rule in the roadmap.

Later:
- Step 7: the domain before the launch push, the weekly email after it (roadmap, A33 and B3).
- Step 6 "Done when" is pages indexed: check Search Console's Pages report.
- Aug–Sep 2027, when internships are posted:
   - Re-check Workday: decisions.md lists the three checks to do before building a reader.
   - Grow the company list again. Batch 3b (UK) sources: Octopus Ventures (179 companies), MMC (82), JamJar (67), Accel. The batch 3 scripts are in `private/batch3-scripts/`.
   - Two [Check]s by hand: Booking.com's public jobs system (open any job's Apply link) and Bloomberg's Avature site.

## Blocking
- Nothing.

## Before announcing it
The site is already indexable (19 Dec), so "going public" here means the launch push: announcing it, the digest. Remove lines when done.
- [ ] **Signup benefit:** press Save signed out on the live site, sign in with Google, and check that the job is saved. Everything up to Google's page is checked live; the rest only with a fake sign-in server.
- [ ] **Description search timeouts** fixed (roadmap, A15 and A16).
- [ ] **Privacy** (docs/privacy-launch.md, "Before promotion"): someone checks the data-request inbox daily (`npm run health` shows if any are waiting); decide on a public contact address (`PRIVACY_CONTACT_EMAIL` on Vercel).
- [ ] The domain (rolesnipe.vercel.app until then).
- [ ] Search volumes for Germany, France, Netherlands (WordStream).
- [ ] Search Console: check the Pages report for indexed pages (step 6 "Done when").
- [ ] Role family 87% on test (target 90%): stays disclosed in the README.
- [ ] Step 8 (parked): build; `/privacy` must not claim EU-only processing; "Built with Llama" on the match page.
