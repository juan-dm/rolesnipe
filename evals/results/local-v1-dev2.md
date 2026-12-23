# Prompt local-v1 on the dev2 set

`python3 evals/score.py --prompt local-v1 --split dev2`: 49 labels (`evals/data/labels.jsonl`, guide version 2) against local-v1's stored answers. Comparison rules: `evals/compare.py`. The stack isn't filtered: items the guide leaves out count against the model. No failed reads.

Accuracy is the share of listings where the whole field matches the label. For the list fields, precision is the share of the model's items that are in the label, and recall the share of the label's items the model found. A failed read adds the label's items to recall's count and none to precision's.

| Field | Accuracy | Precision | Recall |
|---|---|---|---|
| Level | 94% (46/49) |  |  |
| Role family | 82% (40/49) |  |  |
| Cities | 82% (40/49) | 100% (51/51) | 84% (51/61) |
| Languages | 49% (24/49) | 100% (23/23) | 38% (23/61) |
| Stack | 24% (12/49) | – (0/0) | 0% (0/163) |
| Grad years | 90% (44/49) |  |  |
| Visa | 90% (44/49) |  |  |

Target (build plan): at least 90% on level and role family. Met on: Level. A dev set is for comparing prompts: the target counts on the test set.

## By listing language and by country

Accuracy per group, with listings right / listings in the group. The language is the one the listing is written in (the label's); the country is the listing's in the sample. A group under 20 listings is marked "too small": one listing moves its score by more than 5 points, so it can't be compared with the other groups or between prompts.

### By listing language

| Field | en (36) | de (12, too small) | fr (1, too small) |
|---|---|---|---|
| Level | 92% (33/36) | 100% (12/12) | 100% (1/1) |
| Role family | 83% (30/36) | 75% (9/12) | 100% (1/1) |
| Cities | 78% (28/36) | 100% (12/12) | 0% (0/1) |
| Languages | 58% (21/36) | 17% (2/12) | 100% (1/1) |
| Stack | 17% (6/36) | 42% (5/12) | 100% (1/1) |
| Grad years | 86% (31/36) | 100% (12/12) | 100% (1/1) |
| Visa | 86% (31/36) | 100% (12/12) | 100% (1/1) |

### By country

| Field | DE (25) | FR (16, too small) | ES (4, too small) | GB (3, too small) | NL (1, too small) |
|---|---|---|---|---|---|
| Level | 96% (24/25) | 94% (15/16) | 75% (3/4) | 100% (3/3) | 100% (1/1) |
| Role family | 76% (19/25) | 81% (13/16) | 100% (4/4) | 100% (3/3) | 100% (1/1) |
| Cities | 80% (20/25) | 75% (12/16) | 100% (4/4) | 100% (3/3) | 100% (1/1) |
| Languages | 40% (10/25) | 50% (8/16) | 50% (2/4) | 100% (3/3) | 100% (1/1) |
| Stack | 32% (8/25) | 25% (4/16) | 0% (0/4) | 0% (0/3) | 0% (0/1) |
| Grad years | 96% (24/25) | 88% (14/16) | 100% (4/4) | 33% (1/3) | 100% (1/1) |
| Visa | 88% (22/25) | 100% (16/16) | 75% (3/4) | 67% (2/3) | 100% (1/1) |

## Misses

Label, then local-v1's answer.

### Level (3)

- job 8737: other · junior
- job 11602: junior · other
- job 11703: junior · other

### Role family (9)

- job 5715: growth_gtm · other
- job 5921: growth_gtm · other
- job 6238: fde_solutions · other
- job 8759: other · ai
- job 9378: growth_gtm · other
- job 9488: other · growth_gtm
- job 9998: other · data
- job 11727: fde_solutions · other
- job 11786: growth_gtm · ai

### Cities (9)

- job 5640: Paris, Levallois-Perret · Paris
- job 5666: Paris, Levallois-Perret · Paris
- job 5690: Paris, Levallois-Perret · Paris
- job 5921: Munich, Dublin, Berlin · Berlin, Munich
- job 6604: Paris, Marseille, Bordeaux, Biarritz, Brussels · Paris, Marseille, Bordeaux
- job 8373: Berlin, Chemnitz, Dresden · Berlin, Dresden
- job 9210: Ottobrunn · none
- job 9985: Stuttgart, Boston · Stuttgart
- job 10106: Aschheim · none

### Languages (25)

- job 3765: en, es · en
- job 5666: en, fr · en
- job 5715: de, en · none
- job 5921: de, en · de
- job 6604: en · none
- job 6685: fr, en · fr
- job 7873: fr, en · none
- job 8217: de, en · de
- job 8457: en · none
- job 8696: fr, en · none
- job 8842: de, en · none
- job 9039: de, en · none
- job 9040: de, en · none
- job 9060: de, en · none
- job 9378: de, en · none
- job 9971: en · none
- job 10106: de, en · de
- job 10130: de, en · none
- job 11602: en · none
- job 11703: en · none
- job 11727: de, en · none
- job 11775: en, fr · none
- job 11777: de, en · none
- job 11786: en · none
- job 11807: de, en · none

### Stack (37)

- job 2394: Python, Java, C++ · none
- job 3547: Python, SQL, PQL, LangChain, pandas, pydantic, scikit-learn, PyTorch, LlamaIndex, SAP, Oracle, Celonis · none
- job 3600: Articulate Rise, Thought Industries, Transifex, Smartling, GlobalLink, SDLX · none
- job 3765: Greenhouse, Workday, Make · none
- job 5640: Rails, TypeScript, Java, Python, Kotlin, Swift, React Native, Claude Code · none
- job 5666: Python · none
- job 5715: Canva, WordPress · none
- job 6238: Python, R, Matlab, SQL · none
- job 6259: Java, Python, Bash, JavaScript, Go, Foundry, Apollo · none
- job 6291: Python, Java, C++, TypeScript, JavaScript · none
- job 6356: Figma, HTML, CSS, JavaScript, TypeScript · none
- job 6361: Figma, HTML, CSS, JavaScript, TypeScript · none
- job 6604: Python, Airflow, Snowflake, AWS, Google Cloud, Metabase, Terraform, dbt, SQL · none
- job 7873: Salesforce, Outreach, Zapier, n8n · none
- job 8280: HubSpot · none
- job 8373: Storyblok, Claude, iMovie · none
- job 8457: SQL · none
- job 8696: Looker, HubSpot, Google Ads, Meta Ads, TikTok Ads, Zapier, n8n · none
- job 8737: React, TypeScript, Tailwind CSS, Jest, Salesforce · none
- job 8759: Python, SQL, Git, Claude, Claude Code, Cursor, MCP, Linear, Salesforce, HubSpot · none
- job 9039: HubSpot, Salesforce · none
- job 9339: C++, Python · none
- job 9378: ContentStack, Confluence, Miro · none
- job 9488: SQL · none
- job 9971: Python, SQL, DATEV, HubSpot · none
- job 9985: ROS2, Zenoh · none
- job 9998: Python, Bash · none
- job 10105: Arduino, Raspberry Pi · none
- job 10106: Greenhouse · none
- job 10130: HubSpot · none
- job 11602: SysML, Capella, Python, DOORS, Jama, Polarion · none
- job 11703: Salesforce · none
- job 11775: Python, SQL, dbt, Airflow, BigQuery, Google Cloud, Terraform, Cloud Run, Cloud Composer, Fivetran, Hightouch, Elementary, Git, Salesforce, NetSuite, Gong · none
- job 11777: Salesforce, Claude, Gemini · none
- job 11779: SQL, dbt, BigQuery, BlazeSQL, Cursor, Looker Studio, Google Cloud, Git, Python · none
- job 11786: Canva, Figma · none
- job 11807: n8n, Metabase, SQL, Python, Zapier · none

### Grad years (5)

- job 2394: 2027-2028 · not stated
- job 6238: 2027-2028 · not stated
- job 6291: 2027-2028 · not stated
- job 6356: 2028 · not stated
- job 6361: 2027 · not stated

### Visa (5)

- job 6259: no · not_stated
- job 9339: yes · not_stated
- job 10105: no · not_stated
- job 11602: yes · not_stated
- job 11703: no · not_stated
