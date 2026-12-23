# Llama 3.3 70B on Cloudflare, against the local rules and Gemini

Roadmap task A3. Prompt v3 unchanged, answers read on 23 December 2026. Same labels and scorer for all three (`evals/score.py`). Every miss is in the file for each model and set.

## Dev (50 listings)

| Field | Local rules (live today) | Llama 3.3 70B, before the check | Llama, checked | Gemini v3 (retired) |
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

**No verdict yet.** Dev was used to choose the request format, so it can't decide. Dev2 does, by the rule below.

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

**Read this with care.** The check was written while looking at these five mistakes, so 100% on languages is not what to expect on new listings. Dev has only one correct visa answer it could have broken, so that half is barely tested. It can't see a language that is named but not required ("Spanish is a plus"). Dev2 is the real test.

**Frozen on 23 December 2026, before dev2:** prompt v3, the exact request sent to Cloudflare, and the check. A test fails if any of them changes.

## Dev2 (49 listings)

Llama hasn't read it yet: it needs about 6,500 neurons, more than was left of the day's free allowance. The scores it has to beat, from before:

| Field | Local rules (live today) | Llama, checked | Gemini v3 (retired) |
|---|---|---|---|
| Level | 94% (46) | to do | 98% (48) |
| Role family | 82% (40) | to do | 94% (46) |
| Cities | 82% (40) | to do | 94% (46) |
| Languages | 49% (24) | to do | 92% (45) |
| Stack | not read | to do | 71% (35) |
| Grad years | not read | to do | 100% (49) |
| Visa | 90% (44) | to do | 98% (48) |
| Level, role family and languages all right | 39% (19) | to do | 86% (42) |

## What it costs

- **130 neurons per listing**, from 108 to 166 (about 3,700 tokens in, 160 out). Cloudflare's own figure for a request matched our calculation.
- **About 75 listings a day** on the free 10,000 neurons. The roadmap's estimate was 92.
- **Enough for now, with limited room.** On 18 December new jobs needed about 25–55 requests a day (docs/decisions.md). That was before the new company batches (A9 to A12), which will add to it.
- No failed reads and no second tries. Five at a time, 50 listings took 34 seconds.

## Request format

These scores are for plain text answers with the schema in the instructions. Cloudflare's JSON mode was tried first and dropped: all 6 listings tried came back "graduate", 4 of them wrongly, internships included (docs/decisions.md, 23 December 2026).
