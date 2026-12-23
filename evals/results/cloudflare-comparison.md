# Llama 3.3 70B on Cloudflare, against the local rules and Gemini

Roadmap task A3. Prompt v3 unchanged, answers read on 23 December 2026. Same labels and scorer for all three (`evals/score.py`). Every miss is in the file for each model and set.

## Dev (50 listings)

| Field | Local rules (live today) | Llama 3.3 70B | Gemini v3 (retired) |
|---|---|---|---|
| Level | 88% (44) | **98% (49)** | 96% (48) |
| Role family | 94% (47) | 92% (46) | 96% (48) |
| Cities | 78% (39) | **96% (48)** | 96% (48) |
| Languages | 56% (28) | **92% (46)** | 98% (49) |
| Stack | not read | 56% (28) | 72% (36) |
| Grad years | not read | 98% (49) | 98% (49) |
| Visa | 94% (47) | 94% (47) | 98% (49) |
| Level, role family and languages all right | 44% (22) | **84% (42)** | 92% (46) |
| Early-career jobs wrongly hidden | 6 | 1 | 0 |
| Senior or other jobs wrongly shown | 0 | 0 | 2 |

One listing is 2 points, so one listing apart is a tie. Bold: ahead of the local rules by more than that.

**Where Llama is worse than the rules:** it sometimes adds something the listing doesn't say. It added a language in 4 of 50 listings (the rules: 0) and claimed visa sponsorship once where the listing doesn't state it. The rules leave gaps instead. A language that isn't required could put someone off a job they can apply for.

## Dev2 (49 listings)

Not read yet: it needs about 6,500 neurons, more than was left of the day's free allowance.

## What it costs

- **130 neurons per listing**, from 108 to 166 (about 3,700 tokens in, 160 out). Cloudflare's own figure for a request matched our calculation.
- **About 75 listings a day** on the free 10,000 neurons. The roadmap's estimate was 92.
- No failed reads and no second tries. Five at a time, 50 listings took 34 seconds.

## Request format

These scores are for plain text answers with the schema in the instructions. Cloudflare's JSON mode was tried first and dropped: 6 of 6 listings came back "graduate", internships included (docs/decisions.md, 23 December 2026).
