# How well RoleSnipe reads and finds jobs

The detailed scores, how they were made and what they can't tell you. The [README](../README.md) has the short version.

There are two things to score: reading a listing (level, role, cities, languages, visa) and searching.

## Local rules, used today

**How good are the rules?** A stopgap, clearly behind the AI they replace. Scored like the AI further down, on the same 124 test listings:

| Field | Local rules | AI (prompt v3, off since 22 Dec 2026) |
|---|---|---|
| Level | 90% (112/124) | 95% (118/124) |
| Role family | 81% (100/124) | 87% (108/124) |
| Cities | 77% (96/124) | 98% (121/124) |
| Languages required | 49% (61/124) | 95% (118/124) |
| Visa sponsorship | 88% (109/124) | 100% (124/124) |

For languages, cities and visa they miss by leaving the field empty, not by claiming something wrong. In the 223 labelled listings (dev, dev2 and test) they claimed one wrong language and no wrong city, and gave a visa answer only once, correctly. Of the 15 listings labelled `other`, they would have published 1 as early-career; 15 is too few to say how often that happens across the whole site. For the level they read the title, the board's own labels and, since 24 December 2026, the years of experience the description asks for (0 or 1 year, or a range that starts there, counts as junior). They still miss 16 of the 208 early-career listings (26 before), mostly where only the wording of the text shows the level, and don't read graduation years, pay, start dates or technologies. Every miss: [`results/local-v2-test.md`](results/local-v2-test.md), and before that change [`results/local-v1-test.md`](results/local-v1-test.md). Rerun: `npm run local-eval`, then `python3 evals/score.py --prompt local-v2 --split test`.

## Historical AI evaluation

The AI agent reads each listing and fills in fields. This table scores those fields against reference labels on a fixed test set: 124 listings in the five countries, with their text frozen so every prompt and model reads the same thing.

| Field | Prompt v2 (Gemini 3.5 Flash-Lite) | Prompt v3 (same model) |
|---|---|---|
| Level (intern, graduate, junior, other) | 94% (117/124) | 95% (118/124) |
| Role family | 89% (110/124) | 87% (108/124) |
| Cities | 96% (119/124) | 98% (121/124) |
| Languages required | 91% (113/124) | 95% (118/124) |
| Stack | 69% (86/124) | 81% (100/124) |
| Graduation years | 98% (122/124) | 99% (123/124) |
| Visa sponsorship | 99% (123/124) | 100% (124/124) |

A listing counts as right only when the whole field matches (for lists, the same items). The stack isn't filtered: office tools and other items the guide leaves out (Excel, Slack, LinkedIn) count against the model. Target: 90% on level and role family; role family is short with both prompts (v2 by 2 listings, v3 by 3). Prompt v3's rules came from the labelling guide and from misses on the 50-listing dev set, none from the test set; its dev score rose more (role family 92% to 96%) than its test score, which is the gap to expect from tuning on dev. **Known gap:** role family stays under the 90% target on test (87%). 7 of v3's 16 misses there are `other` against `growth_gtm`, mostly roles the label calls `other` that v3 reads as marketing or sales. A second, untouched dev set of 49 listings (`dev2`) scored 94% (46/49) with none of its 3 misses on that boundary, so it gave nothing to tighten the rule from, and no v4 was written; the gap is recorded, not closed ([`results/v3-dev2.md`](results/v3-dev2.md)). Item-level precision and recall, and every miss: [`results/v2-test.md`](results/v2-test.md), [`results/v3-test.md`](results/v3-test.md).

**By the language the listing is written in, and by country (prompt v2; prompt v3's are in its results file).** Groups under 20 listings are marked *too small*: one listing moves their score by more than 5 points, so they can't be compared. No listing in the sample is written in Spanish or Dutch, so those two languages aren't tested yet.

| Field | English (89) | German (21) | French (14, *too small*) |
|---|---|---|---|
| Level | 96% (85/89) | 95% (20/21) | 86% (12/14) |
| Role family | 92% (82/89) | 67% (14/21) | 100% (14/14) |
| Cities | 99% (88/89) | 95% (20/21) | 79% (11/14) |
| Languages required | 92% (82/89) | 95% (20/21) | 79% (11/14) |
| Stack | 69% (61/89) | 76% (16/21) | 64% (9/14) |
| Graduation years | 98% (87/89) | 100% (21/21) | 100% (14/14) |
| Visa sponsorship | 99% (88/89) | 100% (21/21) | 100% (14/14) |

| Field | DE (40) | FR (40) | GB (18, *too small*) | ES (15, *too small*) | NL (11, *too small*) |
|---|---|---|---|---|---|
| Level | 98% (39/40) | 90% (36/40) | 94% (17/18) | 93% (14/15) | 100% (11/11) |
| Role family | 80% (32/40) | 92% (37/40) | 100% (18/18) | 80% (12/15) | 100% (11/11) |
| Cities | 95% (38/40) | 92% (37/40) | 100% (18/18) | 100% (15/15) | 100% (11/11) |
| Languages required | 95% (38/40) | 82% (33/40) | 89% (16/18) | 100% (15/15) | 100% (11/11) |
| Stack | 70% (28/40) | 60% (24/40) | 89% (16/18) | 80% (12/15) | 55% (6/11) |
| Graduation years | 100% (40/40) | 98% (39/40) | 94% (17/18) | 100% (15/15) | 100% (11/11) |
| Visa sponsorship | 100% (40/40) | 100% (40/40) | 94% (17/18) | 100% (15/15) | 100% (11/11) |

**How the labels were made.** Claude labelled every listing blind, from a written guide ([`labelling-guide.md`](labelling-guide.md)) and the listing's text, without seeing the model's answers. Where Claude's label and the model's answer disagreed (68 fields), a second blind Claude pass picked between them, not knowing which was which. It sided with Claude's label 65 times (the 3 it gave to the model were all low-confidence calls): either the labels are better, or two Claude passes share the same habits, and with no hand check there's no telling which. It also labelled 20 fields where the two agreed and gave the same answer on all 20, which only shows that Claude agrees with itself. **Nobody checked the test labels by hand**, so these scores measure agreement with Claude's reading of the guide: a fair way to compare prompts and models, a rougher measure of plain accuracy, and mistakes Claude and the model share aren't caught. On the separate 50-listing dev set, used for trying prompt changes, 20 of the second pass's calls were also checked by hand or in a separate chat, and 2 came out differently. Details: [`docs/decisions.md`](../docs/decisions.md), the "Evals" entries.

Existing answers can be scored offline. External inference is disabled for this release.

## Search results

Search is ranked text search (synonyms, typo tolerance, title above other fields, phrase bonus; words never hide roles). The search eval uses 325 frozen jobs. Claude subagents labelled the earlier sets. Separate Codex Sol agents wrote and labelled the fresh set without access to the search code or its results. Run `npm run search-eval -- --heldout2 --no-desc --verbose` for the frozen title-and-fields benchmark. The older sets use `--heldout` or `--typos`. Description scoring calls the public database function and needs `.env.local` loaded.

| Set | Search | recall@10 | precision@5 | first hit at #1 | MRR |
|---|---|---|---|---|---|
| Held-out (36 queries + 4 nonsense) | old (words became filters) | 53.9% | 51.9% | 58.3% | 0.604 |
| **Held-out, clean first run** | new | **79.6%** | 80.6% | 88.9% | 0.890 |
| Held-out, after fixes from its own misses | new (vocabulary + review fixes) | 90.4% | 89.4% | 88.9% | 0.925 |
| Typos (18 queries + 1 nonsense) | new, title and fields | 85.8% | 85.3% | 94.4% | 0.963 |
| Typos | new, plus description scores | 86.9% | 85.3% | 94.4% | 0.963 |
| Held-out 2 (17 with answers + 3 without) | title and fields | 58.8% | 50.0% | 47.1% | 0.500 |
| Held-out 3 (17 with answers + 3 without) | title and fields | **63.7%** | 58.8% | 58.8% | 0.597 |
| Practice (28 with answers + 2 without) | title and fields, first run | 76.3% | 76.1% | 75.0% | 0.759 |

**The practice set** (24 Dec) is the one to improve search with: 15 searches in English and 15 in Spanish ([searches](search/queries-practice.jsonl), [answers](search/plabels.jsonl)). Run `npm run search-eval -- --practice --no-desc --verbose`. An agent (Claude) wrote and marked them from the frozen job list, before running any and without opening the search code. Another agent checked them and one search was corrected (two missing answers); no person has. In the [first run](search/practice-first-run.txt), 6 of the 28 found nothing: "internship where I can write Rust", "I speak English and want to work with data in Berlin", "consultor de soluciones que hable español", "control de vuelo", "quiero trabajar en Barcelona y hablo francés" and "ciberseguridad". Keep the held-out sets for the final check, so their numbers stay honest.

Run `npm run search-eval -- --heldout3 --no-desc --verbose` for the 22 Dec [third set](search/queries-heldout3.jsonl). An independent agent wrote and [labelled](search/h3labels.jsonl) these queries using the frozen catalog without seeing search code or output. The [first run](search/heldout3-first-run.txt) found a relevant job in the top ten for 11 of 17 answerable queries. All three empty controls returned results, including possible partial matches. The frozen snapshot includes three retired Hive listings in h310. Different queries prevent direct comparison across sets.

The first run on the original held-out set scored 79.6% recall@10. Its 90.4% row followed fixes informed by that set's misses. The typo set is also a development set.

Held-out 2 includes more specific requests across five languages, including city, level, language and working-arrangement combinations. Relevant jobs appeared in the first ten for 10 of 17 answerable queries and at rank one for 8. Six answerable searches returned nothing, and all three queries with no known match returned zero. These results come from a different query set and use frozen titles and fields. The labels are model judgments on catalog fields and have no full human validation. See [the queries](search/queries-heldout2.jsonl), [blind labels](search/h2labels.jsonl), and [first run](search/heldout2-first-run.txt).

Search also looks inside job descriptions through a database function that returns only job ids and scores, never text (`supabase/migrations/20261221154047_job_search_text.sql`). It counts for plain words only, weaker than any title match. Effect on the old sets (recall@10 / precision@5, without → with): dev 98.0 / 99.0 → 98.0 / 98.5, test 89.2 / 94.4 → 87.2 / 90.0, held-out 90.4 / 89.4 → 91.3 / 90.0: no clear gain on 325 jobs, so it stays weak on purpose.

The first 64 queries were used to tune and are not clean (dev 98.0% recall, test 89.2%, see `docs/decisions.md`). Labels are Claude's, the job set is small, and one query is worth about 2.5 points.
