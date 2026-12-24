# Roadmap

Product work as small tasks, for Juan and the agents. [night-shift.md](night-shift.md) says how the 0:00 agent uses it. [status.md](status.md) says where the build is.

**Current phase: A.** User numbers, and the user goals of each phase, are private and not in this file.

## This week: until Sunday 3 January 2027

Approved by Juan on 23 December. **All four goals were done on 24 December.**

| Goal | Start | Tasks | Result |
| --- | --- | --- | --- |
| **150 core tech roles live** | 104 roles from 37 companies | A9, A10, A14 | **Done:** 437 roles from 173 companies. 132 new companies loaded. At least 11 of the 437 are jobs abroad (A35) |
| **The Cloudflare model scored on dev and dev2** | not started | A2, A3 | **Done, and it passes the rule for A4.** Level, role family and languages all right: 90% on dev (local rules 44%) and 80% on dev2 (local rules 39%) |
| **The home page opens on tech roles** | opens on everything | A18 | **Done:** live on home and search |
| **The search timeout fix is ready:** written, tested and waiting for Juan's yes | cause known | A15 | **Done, and applied (A16):** 20 fresh searches on the live site after the new companies, no timeout |

**Core tech** means intern, graduate and junior roles in software engineering, data, AI, product, and forward deployed or solutions engineering. Count it with:

```sql
select count(*) from public_jobs
where level in ('intern','graduate','junior')
  and role_family in ('swe','ai','data','product','fde_solutions');
```

Each Sunday the night shift compares the result with the goal, says why, and proposes one ambitious goal for the next week in a `[Goal]` pull request. Merging it is Juan's approval.

### Past weeks

| Week to | Goal | Result | Why |
| --- | --- | --- | --- |

## How tasks work

- **Agent alone:** an agent can take it from start to an open pull request. Nothing goes live until Juan merges.
- **Needs Juan:** a decision, a dashboard, money, a change to the live database, or another AI model.
- A task is done when the pull request with its number is merged. A pull request closed without merging is a no.
- Someone has a task when there is an open branch or pull request with its number. `night/` branches are the night shift's, the rest are Juan's.
- If Juan changes direction, this file changes the same day.
- Phases have no dates. Each one ends when its "Done when" is true. Only the weekly goal has a date.
- Sizes: S is a small change in one place, M touches several files and needs new tests. Split anything bigger.
- Numbers marked (e) are estimates.

## Phase A: more tech jobs, read correctly

**Goal:** a student looking for a tech job finds enough open roles to come back, and the site knows which languages each one needs.

**Done when:** 200 open core tech roles are shown (104 on 23 December), and the required languages are right on at least 80% of the test listings (49% today).

**Change direction if:** two batches of companies add under 15 core tech roles each. Then the missing jobs sit on systems we can't read, and the next step is A25 instead of more companies.

### Reading jobs with AI, free plan only

**A1. Checks on every pull request** · agent alone · S
- Goal: a broken change shows up before Juan looks at it. Today checks run only after a merge.
- Done when: `npm run check` runs on each pull request with no secrets and read-only rights, and passes on its own.
- Depends on: nothing. Merging a workflow file may only work on GitHub's website: say so in the pull request.

**A2. Cloudflare connection** · agent alone · M
- Goal: the extraction can talk to Workers AI through the same interface as before (`lib/extract/llm.ts`).
- Done when: tests with made-up replies cover a good answer, broken JSON, a timeout and the daily limit (429, which stops the run). Token and neuron use is logged per job. `.env.example` has the two new names, no values. A scoring script reads `evals/data/listings.jsonl`, writes answers only to a local file, needs no database key, and continues with the listings that have no answer yet.
- Depends on: nothing.

**A3. Score Llama 3.3 70B on dev and dev2** · agent alone · M
- Goal: know if it reads jobs better than the local rules.
- Done when: `evals/results/` has a table for 50 dev and 49 dev2 listings against the local rules and prompt v3, plus measured neurons per job and jobs per day. Any prompt change is a new version folder, tuned on dev only. The free allowance covers about 92 listings a day (e), so this takes two nights: dev, then dev2. After each night, copy the answers file to `~/job-radar/evals/data/`, where the next night picks it up.
- Depends on: A2.

**A4. Score it once on test** · agent alone · S
- Goal: an honest final number.
- Done when: the 124 test listings are scored once with the version chosen in A3, over two nights, and the README table has the result, good or bad. Skip it unless A3 passes on dev2: more listings right than the local rules on level, on languages, and on level, role family and languages all right together, and at most one listing fewer on role family (rule set by Juan on 23 December, before dev2 was read).
- Depends on: A3.

**A5. Try a second, cheaper model** · needs Juan (another AI model)
- Goal: cover more jobs a day. Llama fits about 90 a day in the free allowance (e), which may be too few after the company list grows.
- Done when: the same table exists for one model Juan picks. Candidates: gpt-oss-120b, about 100 a day (e), or gemma-4-26b, about 330 a day (e).
- Depends on: A3.

**A6. Put it in the hourly run, switched off** · needs Juan (his go after seeing the scores), then an agent can build it · M
- Goal: everything ready to turn on.
- Order: core tech jobs are read by the AI first, because the free allowance covers only about 75 jobs a day. The rest wait their turn and keep the local rules' answer until then.
- Done when: `classify` can use Workers AI behind a setting that is off by default, reads core tech jobs first, stops at a daily cap below the free allowance, falls back to the local rules, and never overwrites a better earlier answer. The new privacy text and "Built with Llama" show only when the setting is on. The existing table fits, or a migration is written and not applied.
- Depends on: A4 beating the local rules, and Juan's go.

**A7. Turn it on** · needs Juan
- Goal: new jobs are read by AI.
- Done when: the two Cloudflare names are in Vercel's production settings, the setting is on, and the first 24 hours are checked.
- Depends on: A6.

**A8. Count the jobs we miss** · agent alone · S
- Goal: know how many early-career jobs are read but never shown.
- Done when: a results file covers 100 open tech-looking jobs in the five countries that we don't show, with title, company, and whether each should have been shown and why it wasn't. No descriptions.
- Depends on: nothing.

**A34. Read years of experience in descriptions** · agent alone · M
- Goal: show the junior jobs we hide today. The rules mostly read the title, so "Product Manager" with "1–2 years of experience" in the text is left out. A8 found 15 such jobs in 100.
- Done when: the rules in `lib/extract/local.ts` use the years asked for in the description, the local scores don't drop on dev, dev2 or test, and the pull request lists the jobs that would appear, with title, company and the years asked for. No descriptions. Tune on dev only. Without the database key, score before and after from the local copy in `evals/data/listings.jsonl`.
- Depends on: A8.

**A35. Jobs abroad that show as local** · agent alone · S
- **#22 is parked as a draft: replaced by a simpler rule.** Don't continue it or its branch. It doesn't count as someone having this task: start a new branch, `night/a35-simple-rule`, from `main`.
- Goal: a job in New York filed under a company's London office doesn't show as a UK job. 11 of the core tech roles on the site are like that (24 December).
- The rule: hide a job only if its location is clearly abroad **and** its advert never says it is, or can be, in one of our five countries. When in doubt, the job stays.
- Done when: the rule is tested on the 186 jobs in [the comment on #22](https://github.com/juan-dm/rolesnipe/pull/22#issuecomment-8030079298), and none of the 31 that say they are, or can be, in our countries is hidden. The location spellings Codex lists there keep their job too. The pull request lists every job that would leave the site. Adverts close, so put the cases in the tests as made-up jobs with the same location and wording.
- Pull request only: Juan decides on the merge.
- Depends on: nothing.

### More companies

Only on the job systems we already read: Greenhouse, Ashby, Lever, Personio, Recruitee, Teamtailor and Workable. Pick companies likely to hire interns, graduates or juniors in tech. A company's own website is a new site: read its robots.txt and terms first, or find the board without it. A9 to A13 change the same file, so only one of them is open at a time.

**A9. Batch 4: most open tech roles first** · agent alone · M
- Goal: the biggest step towards the week's number.
- Done when: `data/companies.csv` has 30 or more new companies from any of the five countries, each with at least one core tech role open today and 25 or more between them. Count roles by running the local rules (`lib/extract/local.ts`) on each board's postings in the five countries, because the site only shows what those rules recognise. `npm run check-boards` has confirmed each board. The pull request lists each one with its country, system and number of core tech roles, and the expected new total.
- Depends on: nothing.

**A10. Batch 5: the next best** · agent alone · M. Same goal and "done when" as A9. Depends on: A9 merged.

**A11. Batch 6: UK, Germany and the Netherlands** · agent alone · M
- Goal: employers that hire students every year, even with nothing open today.
- Done when: as A9, but a company counts if it had an intern, graduate or junior tech role in the past year, with a link that shows it.
- Depends on: A10 merged.

**A12. Batch 7: France and Spain** · agent alone · M. Same goal and "done when" as A11. Depends on: A11 merged.

**A13. Second look at the companies we can't read** · agent alone · S
- Goal: some of the 27 with no known system may have moved to one we read.
- Done when: each has a result and a date in its notes, and the ones found are filled in.
- Depends on: no other company pull request being open.

**A14. Load a batch** · needs Juan (live database), once per batch
- Goal: the new companies' jobs appear the same day.
- Done when: Juan has merged the batch and said yes to `npm run load-companies`, the new boards have been read, the core tech count is written on the pull request, and the next health check is clean.
- Depends on: the batch.

**A36. Terms of our 7 job systems** · agent alone · S
- Goal: know what Greenhouse, Ashby, Lever, Personio, Recruitee, Teamtailor and Workable say about commercial use and about republishing listings.
- Done when: `~/job-radar/private/research/job-system-terms.md` answers both questions for each of the seven, with the exact wording, the link and the date read, or says the terms don't cover it. Read each site's robots.txt first.
- The results go only in that file: no pull request, and only "Research note ready" in the public report. The task is done when the file covers all seven.
- Depends on: nothing.

**A37. Which internships do we miss?** · agent alone · S
- Goal: know which tech roles another public list has and we don't, and why.
- Compare the public CSV of [europe-tech-internships-2027](https://github.com/wiks-sq/europe-tech-internships-2027) by wiks-sq (CC BY 4.0, already credited in the README) with our live jobs, for our five countries only.
- Done when: a file in `evals/results/` lists the roles we miss, with title, company, country and the reason, such as: company not in our list, a job system we can't read, read but not shown, or already closed. It counts each reason, credits the list, and proposes the companies worth adding, with their job system. No descriptions.
- It only reports and proposes. No new job system without Juan's yes.
- Depends on: nothing.

### Faster and clearer

**A15. Search index for shown jobs only: write it** · agent alone · M
- Goal: stop the description search timing out. The index covers all 5,027 jobs with a description, but the site shows about 320.
- Done when: a migration file limits it to shown jobs and keeps it up to date, the pull request has the dry-run output and the size and speed before and expected after, and search results stay the same on `npm run search-eval`.
- Depends on: nothing.

**A16. Search index: apply it** · needs Juan (live database)
- Goal and done when: 20 fresh searches on the live site give no timeout in the logs.
- Depends on: A15.

**A17. Keep the job list in memory longer** · agent alone · S
- Goal: fewer database reads. The list is fetched again every minute, but each job board is read about once a day, in runs 30 minutes apart.
- Done when: it's kept for about 15 minutes and a change still shows within 30 minutes of being read.
- Depends on: nothing.

**A18. Tech roles first** · agent alone · M
- Goal: the first list a visitor sees is core tech.
- Done when: home and search open on the five tech groups, growth and sales are one tap away, "other" is hidden, and old shared links still show the same jobs.
- Depends on: nothing.

**A19. Honest numbers on the home page** · agent alone · S
- Goal: "You can apply to 301 of 301" tells a visitor nothing.
- Done when: before anyone answers, the box asks for languages and study year. After, it separates jobs that say yes from jobs that don't say.
- Depends on: nothing.

**A20. Home page title and description** · agent alone · S
- Goal: search results say what the site is. The title is only "RoleSnipe" today.
- Done when: the home page has a clear title and description, checked in the page's code.
- Depends on: nothing.

**A21. Role, city and company titles and descriptions** · agent alone · S
- Goal: each page describes itself. They all share one description today.
- Done when: every role, city and company page has its own, built from its real open roles, with tests.
- Depends on: A20.

**A22. Page listing all companies** · agent alone · S
- Goal: `/companies` says "not found" today. People and search engines need a way into the company pages.
- Done when: it lists companies with open early-career roles and their count, and is in the sitemap and the footer.
- Depends on: nothing.

**A23. Preview image for shared links** · agent alone · S
- Goal: a link pasted in a chat shows the name and what the page is.
- Done when: home, role, city and company pages have one, with no numbers that go out of date.
- Depends on: A21.

**A24. README that explains the project** · agent alone · S
- Goal: it still says "early setup".
- Done when: a stranger learns in two minutes what it does, how it works, how well it reads jobs, and what's missing, with one picture. The detailed results move to `evals/`.
- Depends on: A4 for the final scores. Can start before.

**A25. Workday, second look** · needs Juan (new data source)
- Goal: decide whether to build a reader. Many large employers use it.
- Done when: the three checks in decisions.md are answered with current evidence.
- Depends on: Juan asking for it, or two weak batches.

### Ready for the first users

**A26. New searches to practise on** · agent alone · M
- Goal: a way to improve search without looking at the benchmark.
- Done when: 30 new searches in English and Spanish have marked answers, separate from every older set, with a first score.
- Depends on: A18.

**A27. Better search results** · agent alone · M
- Goal: fewer searches that miss good jobs.
- Done when: the A26 score goes up, no older set goes down, and the pull request shows which searches changed.
- Depends on: A26.

**A28. How many new jobs does a person get each week?** · agent alone · S
- Goal: decide if a weekly email is worth opening.
- Done when: a table shows new matching jobs per week for 12 typical profiles over the last four weeks, and suggests what to do in an empty week.
- Depends on: nothing. Better after A14.

**A29. Demo tracker for recordings** · agent alone · S
- Goal: film the tracker with no real person's data.
- Done when: a page that only exists when running locally shows a tracker full of made-up entries. A test proves the live build doesn't include it.
- Depends on: nothing.

**A30. Count regular users: write it** · agent alone · M
- Goal: a number for "came back". A regular is a signed-in person active in two of the last four weeks.
- Done when: a migration stores one row per person per week and nothing else, old rows are deleted after 12 weeks, deleting the account removes them, the privacy page says so, and `npm run metrics` prints the count. Codex has reviewed it.
- Depends on: nothing.

**A31. Count regular users: apply it** · needs Juan (live database)
- Goal: the count starts before the first visitors arrive.
- Done when: applied and seen working with Juan's own account.
- Depends on: A30.

**A32. Ready for the domain** · agent alone · S
- Goal: changing the address takes minutes.
- Done when: no page depends on the old address, old links would redirect, and the pull request has the click list for the domain, sign-in and Search Console.
- Depends on: nothing.

**A33. Domain, privacy and sign-in test** · needs Juan
- Goal: nothing embarrassing or unlawful waits for the first visitors.
- Done when: the site runs on its own domain, `/privacy` names who runs it and has a working contact address that is read daily, the "Before promotion" list in privacy-launch.md is done, and Save → Google → saved works on the live site.
- Depends on: A32.

**Launch check.** Phase B starts as soon as A7, A16, A31 and A33 are done and the phase's two numbers are reached. If the AI doesn't beat the local rules, Juan decides whether to start without it.

## Phase B: the first regular users (from the launch check)

**Goal:** people who try it have a reason to come back each week.

**Done when:** the weekly email is live, B1 to B5 and B12 to B20 are done, and Juan says the phase's user goal is reached.

**Change direction if:** people try it and don't come back. Then stop adding features and ask ten of them why.

**Order, set by Juan on 24 December:** B12 → B13 and B14 → B15 → B16 → B17, B2, B18 and B3 → B19 and B1 → B20. B12 to B16 can be built side by side. A task that is waiting for something doesn't hold up the next one. B4 and B5 can be done now, together with phase A.

Juan has approved building the tasks in that order. Merging, sending any email and changing the live database still need his yes each time.

### Sign-up, email and pages, in order

**B12. Where visitors and sign-ups come from** · agent alone · M
- Goal: know which links bring people who sign up, not only people who look.
- Done when: `npm run metrics` shows visits and sign-ups for each source (the tag in the link, or the site they came from). After a person's first save, one optional question asks where they heard about us: fixed answers, no typing, easy to close, asked once. Both are counted without saying who the person is or which job it was. The privacy page and the counting rule in `AGENTS.md` change in the same pull request.
- Depends on: nothing. Easier after A30, which changes the same files.

**B13. Offer an account at two better moments** · agent alone · M
- Goal: people hear what an account does for them when it's useful, not only when they press Save.
- Done when: the sign-up panel can also open after the "Can I apply?" answer and after the third job a person opens. It always closes, shows by itself once a visit at most, and stays away for a week after someone closes it. Search, job details and Apply work the same without an account. The answers the person gave are kept after they sign in. The panel's views and sign-ups are counted for each moment, and the privacy page and the counting rule in `AGENTS.md` say so.
- Depends on: A19.

**B14. Only show jobs I can apply to, and hide ones I've seen** · agent alone · M
- Goal: every visit gets quicker, and an account is worth more.
- Done when: a signed-in person can turn on each one by itself in search and in the lists. "Can apply" uses their profile. A job that doesn't say is never counted as a yes, and the person chooses whether to see those. Seen jobs are remembered only in the browser, one tap brings them back, and the privacy page says so. The sign-up panel mentions both.
- Depends on: A19.

**B15. A clear "Send this list" button** · agent alone · S
- Goal: sending a list to a friend is obvious. Today it's a small link inside the filters.
- Done when: every list has the button without opening the filters, one tap on a phone opens WhatsApp or copies the link, and the friend sees the same list.
- Depends on: nothing.

**B16. Research where we may share the site** · agent alone · S
- Goal: only share it where the rules allow that.
- Done when: a private note has up to 15 places, each with its own rule, the link, the date read and a draft. Never read a site that forbids automated reading, and never post, join or make an account.
- The results stay private: no pull request, and no names in public reports. **Done** by day on 24 December.
- Depends on: nothing.

**B17. Follow a company: write it** · agent alone · M
- Goal: "tell me when this company opens an internship". Useful even when nothing fits today.
- Done when: a signed-in person can follow and unfollow a company and see the ones they follow. Deleting the account removes them, and the privacy page says so. Migration written, not applied. The button stays hidden until the email really sends (B3). Codex has reviewed it.
- Depends on: A30.

**B2. Weekly email: build it without sending** · agent alone · M
- Goal: "new for you this week" in the inbox.
- Done when: the email renders from a made-up profile. It's written when there are three or more new matching jobs, or after two weeks with at least one, and never when there's nothing. One a week at most, always on the same day, with a one-click way out, and off until a person turns it on. Matching happens in the browser today, so the privacy page changes too. Migration written, not applied. Codex has reviewed it.
- Depends on: A28, A30.

**B18. Followed companies and closed jobs in the email** · agent alone · M
- Goal: two more reasons to open it: a company you follow has opened a role, and a job you saved has closed.
- Done when: both are part of the same email as B2, so a person still gets one a week at most. Each has its own switch, off until the person turns it on, and is only written when it's true. Nothing is sent. Codex has reviewed it.
- Depends on: B2, B17.

**B3. Weekly email: send it** · needs Juan (new service, domain, live database)
- Goal: a reason to come back each week.
- Done when: Juan has applied the B2 and B17 migrations and gets his own email first, then the people who asked for it. The A28 count is repeated before it goes to everyone who asked: if most people still get few new jobs, following a company comes first and the other email stays rare.
- Depends on: B18, A33.

**B19. Company pages that answer the search** · agent alone · M
- Goal: someone who searches for a company's internships finds what's open there.
- Done when: each company page with open early-career roles says in its first lines what is open, where, and which languages the ads ask for. The title and description match, it's in the sitemap, and jobs that don't say are named as such. Companies with nothing open stay out of the sitemap.
- Depends on: A7, A21.

**B1. Pages for "English is enough"** · agent alone · M
- Goal: answer what our first visitors search for, such as tech internships in Spain in English.
- Done when: one page per country with at least 5 open roles where the listing confirms English is enough, with text that says how we know. No page with fewer. Spain first, then France and the Netherlands, Germany last.
- Depends on: A7, A21.

**B20. Findings page: how many tech internships need the local language** · agent alone · M
- Goal: a true, useful count that other sites can point to.
- Done when: one page shows, for each country, how many open tech internships ask for the local language, how many say English is enough and how many don't say. It has the date, how we counted, and how often our reader gets languages wrong on the test listings.
- Depends on: A7.

### More for people who come back

**B4. New since your last visit** · agent alone · S
- Goal: honest curiosity. "9 new roles since Tuesday", or nothing.
- Done when: the last visit is kept only in the browser and the privacy page says so.
- Depends on: A18.

**B5. Progress in the tracker** · agent alone · M
- Goal: see your own work: applied this week, last four weeks, replies waiting.
- Done when: it uses only what the person already entered, counts weeks and not days, and a quiet week loses nothing.
- Depends on: nothing.

**B9. Match agent: score it offline** · agent alone · M
- Goal: know if AI can rank jobs for a person well enough to ship.
- Done when: 20 made-up people and 200 real jobs have marked answers, and the ranking is compared with today's filters. Nothing on the site.
- Depends on: A7.

**B10. Closed jobs keep less text: write it** · agent alone · S
- Goal: stay inside the free database size as companies grow.
- Done when: a migration drops description text of jobs closed for over 90 days, and the pull request says how much space it frees and what is lost for good. A closed job's title, company, and opening and closing dates are never deleted: next season they show when a company opened last year.
- Depends on: A15.

**B11. Closed jobs keep less text: apply it** · needs Juan (deletes data)
- Goal: free the space.
- Done when: Juan has said yes, it ran, and the shown jobs are unchanged.
- Depends on: B10.

## Phase C: people bring people

**Goal:** it grows without a push from us.

**Done when:** Juan says the phase's user goal is reached.

Split these into smaller tasks when the phase starts.

- **C1. Match agent on the site** · needs Juan. With limits per person and logged use. Depends on: B9 beating the filters.
- **C2. Public profiles: design** · needs Juan. Off by default, hidden from search engines, showing studies, skills and totals. Never company names or rejections. Depends on: phase B finished.
- **C3. Public profiles: build** · agent alone up to a pull request. Depends on: C2.
- **C4. Company batches for the hiring season** · agent alone, loading needs Juan. Repeat A9 to A12 before companies post most of their internships.
- **C5. Workday, if A25 said yes** · needs Juan.
- **C6. Free plan warnings** · agent alone. `npm run health` says when the database, email or hosting passes 70% of its free limit.
- **C7. Fresh test set of 250 listings** · needs Juan (labels). The current one has been used for every version.

### Later, only after Juan's go and clear job-system terms

These three pass our job list on to others. None starts until Juan says go and the terms of the job systems we read (A36) clearly allow it. The numbers stay the same as before.

**B6. Public read-only API** · needs Juan (his go, and clear job-system terms), then an agent can build it · M
- Goal: other people can build on the job list.
- Done when: one address returns shown jobs with filters and pages, no descriptions, cached so it can't overload the database, with a documentation page and tests.
- Depends on: A17.

**B7. MCP server** · needs Juan (his go, and clear job-system terms), then an agent can build it · M
- Goal: ask Claude or another assistant "which internships in Berlin can I apply to?" and get our jobs. MCP is the standard way an AI assistant uses an outside tool.
- Done when: a read-only server offers search, job details and "can I apply", works in one real assistant, and has a short guide. Nothing about the person asking is stored.
- Depends on: B6.

**B8. List the MCP server** · needs Juan (public listing under his account)
- Goal: people who use AI assistants can find it.
- Done when: it's in the official registry.
- Depends on: B7, A33.

## Not doing

- Daily streaks, countdowns that aren't real deadlines, or invented activity.
- Applying for people, LinkedIn data, or sites that forbid automated reading.
- Pages made only for search engines, with few or no jobs on them.
