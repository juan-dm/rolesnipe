# Llama 3.3 70B on Cloudflare, against the local rules and Gemini

Roadmap task A3. Prompt v3 unchanged, answers read on 23 December (dev) and 24 December 2026 (dev2). **Result: it passes the rule set before dev2.** Same labels and scorer for all three (`evals/score.py`). Every miss is in the file for each model and set.

## Dev (50 listings)

| Field | Local rules, local-v1 | Llama 3.3 70B, before the check | Llama, checked | Gemini v3 (retired) |
|---|---|---|---|---|
| Level | 88% (44) | 98% (49) | **98% (49)** | 96% (48) |
| Role family | 94% (47) | 92% (46) | 92% (46) | 96% (48) |
| Cities | 78% (39) | 96% (48) | **96% (48)** | 96% (48) |
| Languages | 56% (28) | 92% (46) | **100% (50)** | 98% (49) |
| Stack | not read | 56% (28) | 56% (28) | 72% (36) |
| Grad years | not read | 98% (49) | 98% (49) | 98% (49) |
| Visa | 94% (47) | 94% (47) | 96% (48) | 98% (49) |
| Level, role family and languages all right | 44% (22) | 84% (42) | **90% (45)** | 92% (46) |
| Early-career jobs wrongly hidden | 6 | 1 | 1 | 0 |
| Senior or other jobs wrongly shown | 0 | 0 | 0 | 2 |

One listing is 2 points, so one listing apart is a tie. Bold: ahead of the local rules by more than that.

**Where Llama is worse than the rules:** before the check, it sometimes adds something the listing doesn't say. It added a language in 4 of 50 listings (the rules: 0) and claimed visa sponsorship once where the listing doesn't state it. The rules leave gaps instead. A language that isn't required could put someone off a job they can apply for.

Dev was used to choose the request format, so it can't decide. Dev2 does, by the rule below.

## The pass rule

Written on 23 December 2026, before Llama read any dev2 listing, and approved by Juan. The model goes on to the test set (A4) only if all four hold on dev2, against the local rules' scores there. **The checked answers are the ones that count** (next section). The unchecked scores are shown beside them for information. `python3 evals/verdict.py --split dev2` applies the rule.

| On dev2 (49 listings) | Local rules | Llama needs |
|---|---|---|
| Level | 46 | 47 or more |
| Languages | 24 | 25 or more |
| Level, role family and languages all right | 19 | 20 or more |
| Role family | 40 | 39 or more (at most one listing worse) |

## The check on made-up facts

`lib/extract/evidence.ts` keeps a required language only if the listing names it somewhere other than in "send your CV in …", and a visa answer only if the listing talks about visas or the right to work. Otherwise the answer becomes "not stated". It never adds anything.

| On dev | Caught | Correct answers broken |
|---|---|---|
| Languages | 4 of 4 | 0 of 52 |
| Visa | 1 of 1 | 0 of 1 |

**Read this with care.** The check was written while looking at these five mistakes, so 100% on languages is not what to expect on new listings. Dev has only one correct visa answer it could have broken, so that half is barely tested. It can't see a language that is named but not required ("Spanish is a plus"). Dev2 is the real test (below).

**Frozen on 23 December 2026, before dev2:** prompt v3, the exact request sent to Cloudflare, and the check. A test fails if any of them changes.

## Dev2 (49 listings): pass

Read once, on 24 December 2026, with the prompt, request and check frozen the day before. All four conditions hold, so Llama goes on to the test set (A4).

| The rule, on dev2 | Local rules | Llama needed | Llama got | |
|---|---|---|---|---|
| Level | 46 | 47 | 47 | pass, with nothing to spare |
| Languages | 24 | 25 | 49 | pass |
| Level, role family and languages all right | 19 | 20 | 39 | pass |
| Role family | 40 | 39 | 40 | pass, same as the rules |

| Field | Local rules, local-v1 | Llama 3.3 70B, before the check | Llama, checked | Gemini v3 (retired) |
|---|---|---|---|---|
| Level | 94% (46) | 96% (47) | 96% (47) | 98% (48) |
| Role family | 82% (40) | 82% (40) | 82% (40) | 94% (46) |
| Cities | 82% (40) | 96% (47) | **96% (47)** | 94% (46) |
| Languages | 49% (24) | 96% (47) | **100% (49)** | 92% (45) |
| Stack | not read | 55% (27) | 55% (27) | 71% (35) |
| Grad years | not read | 100% (49) | 100% (49) | 100% (49) |
| Visa | 90% (44) | 98% (48) | 96% (47) | 98% (48) |
| Level, role family and languages all right | 39% (19) | 76% (37) | **80% (39)** | 86% (42) |
| Early-career jobs wrongly hidden | 2 | 1 | 1 | 0 |
| Senior or other jobs wrongly shown | 1 | 1 | 1 | 1 |

**What this shows**
- **Languages are the gain.** Almost all of the jump in "all right" comes from them.
- **Level is a tie on this set.** One listing apart: the rules got two wrong that Llama got right, and Llama one that the rules got right. Dev showed a bigger gap (49 against 44).
- **Role family is no better than the rules**, and under the 90% target. In 4 of the 9 misses Llama says "ai" for a job that isn't an AI role, and in 2 it says "other" for a growth or go-to-market job.
- **The check removed 2 made-up languages and broke 1 correct visa answer.** None of the 61 correct languages was lost. The visa answer is job 6259: the label and Llama both say "no", but the listing only asks for UK security clearance, which the check doesn't count as talk about work rights. Over both sets it has fixed 7 made-up facts and broken 1 of 5 correct visa answers. It stays as it is: changing it now would mean tuning on dev2.

## Test (124 listings): the comparison, written before it is read

Written on 24 December 2026. Llama had read no test listing. The set is read once, 62 listings a night, and nobody scores or looks at the answers until all 124 are in. The script, `score.py` and `verdict.py` enforce this.

**What is compared:** Llama's checked answers, with prompt v3, the request and the check frozen since 23 December, against two versions of the local rules:
- **local-v2**, the rules of pull request #21 (commit `83c2601`), live since it was merged on 24 December. They also read the years of experience in the description. This is the comparison that matters most, because it is what the site uses instead of Llama.
- **local-v1**, the rules before that, which Llama was compared with on dev and dev2.

**How:** `python3 evals/verdict.py --split test` prints everything, for each version of the rules:
1. Every field for every reader, and early-career jobs wrongly hidden or wrongly shown.
2. Per field, how many listings only Llama gets right and how many only the rules get right. Equal totals can hide different mistakes.
3. The four conditions of the dev2 rule, against each version. They are there to read the result by, not a new pass mark: what happens next (A6) is Juan's decision.

All of it is reported, good or bad. Nothing is changed and read again.

**The scores to compare with**, known before:

| Field | Rules, local-v1 | Rules, local-v2 | Gemini v3 (retired) |
|---|---|---|---|
| Level | 85% (106) | 90% (112) | 95% (118) |
| Role family | 81% (100) | 81% (100) | 87% (108) |
| Cities | 77% (96) | 77% (96) | 98% (121) |
| Languages | 49% (61) | 49% (61) | 95% (118) |
| Stack | not read | not read | 81% (100) |
| Grad years | not read | not read | 99% (123) |
| Visa | 88% (109) | 88% (109) | 100% (124) |
| Level, role family and languages all right | 35% (44) | 36% (45) | 79% (98) |
| Early-career jobs wrongly hidden | 18 | 12 | 4 |
| Senior or other jobs wrongly shown | 0 | 0 | 1 |

**Read local-v2's level with care.** It was tuned on dev, but one more change was tried and taken out because it hid two correct jobs on the test set (#21). So its 90% had a little help from this set, and Llama's score has none.

## What it costs

- **132 neurons per listing** over the 99 listings, from 108 to 185 (about 3,800 tokens in, 155 out). Dev2 used 6,602 in all. Cloudflare's own figure for a request matched our calculation.
- **About 75 listings a day** on the free 10,000 neurons. The roadmap's estimate was 92.
- **Enough for now, with limited room.** On 18 December new jobs needed about 25–55 requests a day (docs/decisions.md). That was before the new company batches (A9 to A12), which will add to it.
- No failed reads and no second tries. Five at a time, 50 listings took 34 seconds.
- **The test set needs two days:** 124 listings at this rate is about 16,400 neurons.

## Request format

These scores are for plain text answers with the schema in the instructions. Cloudflare's JSON mode was tried first and dropped: all 6 listings tried came back "graduate", 4 of them wrongly, internships included (docs/decisions.md, 23 December 2026).
