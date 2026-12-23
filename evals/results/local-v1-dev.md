# Prompt local-v1 on the dev set

`python3 evals/score.py --prompt local-v1 --split dev`: 50 labels (`evals/data/labels.jsonl`, guide version 2) against local-v1's stored answers. Comparison rules: `evals/compare.py`. The stack isn't filtered: items the guide leaves out count against the model. No failed reads.

Accuracy is the share of listings where the whole field matches the label. For the list fields, precision is the share of the model's items that are in the label, and recall the share of the label's items the model found. A failed read adds the label's items to recall's count and none to precision's.

| Field | Accuracy | Precision | Recall |
|---|---|---|---|
| Level | 88% (44/50) |  |  |
| Role family | 94% (47/50) |  |  |
| Cities | 78% (39/50) | 100% (53/53) | 76% (53/70) |
| Languages | 56% (28/50) | 100% (21/21) | 40% (21/52) |
| Stack | 36% (18/50) | – (0/0) | 0% (0/145) |
| Grad years | 88% (44/50) |  |  |
| Visa | 94% (47/50) |  |  |

Target (build plan): at least 90% on level and role family. Met on: Role family. A dev set is for comparing prompts: the target counts on the test set.

## By listing language and by country

Accuracy per group, with listings right / listings in the group. The language is the one the listing is written in (the label's); the country is the listing's in the sample. A group under 20 listings is marked "too small": one listing moves its score by more than 5 points, so it can't be compared with the other groups or between prompts.

### By listing language

| Field | en (42) | de (5, too small) | fr (3, too small) |
|---|---|---|---|
| Level | 86% (36/42) | 100% (5/5) | 100% (3/3) |
| Role family | 93% (39/42) | 100% (5/5) | 100% (3/3) |
| Cities | 76% (32/42) | 100% (5/5) | 67% (2/3) |
| Languages | 67% (28/42) | 0% (0/5) | 0% (0/3) |
| Stack | 36% (15/42) | 40% (2/5) | 33% (1/3) |
| Grad years | 86% (36/42) | 100% (5/5) | 100% (3/3) |
| Visa | 93% (39/42) | 100% (5/5) | 100% (3/3) |

### By country

| Field | DE (10, too small) | ES (10, too small) | FR (10, too small) | GB (10, too small) | NL (10, too small) |
|---|---|---|---|---|---|
| Level | 90% (9/10) | 70% (7/10) | 100% (10/10) | 80% (8/10) | 100% (10/10) |
| Role family | 90% (9/10) | 90% (9/10) | 90% (9/10) | 100% (10/10) | 100% (10/10) |
| Cities | 80% (8/10) | 80% (8/10) | 70% (7/10) | 90% (9/10) | 70% (7/10) |
| Languages | 30% (3/10) | 60% (6/10) | 40% (4/10) | 90% (9/10) | 60% (6/10) |
| Stack | 40% (4/10) | 40% (4/10) | 40% (4/10) | 10% (1/10) | 50% (5/10) |
| Grad years | 100% (10/10) | 90% (9/10) | 100% (10/10) | 70% (7/10) | 80% (8/10) |
| Visa | 100% (10/10) | 90% (9/10) | 80% (8/10) | 100% (10/10) | 100% (10/10) |

## Misses

Label, then local-v1's answer.

### Level (6)

- job 4671: junior · other
- job 5910: junior · other
- job 5912: junior · other
- job 10358: junior · other
- job 10562: junior · other
- job 11399: junior · other

### Role family (3)

- job 3957: ai · other
- job 8707: swe · other
- job 8815: growth_gtm · other

### Cities (11)

- job 2267: Amsterdam, Berlin, Belgrade · Amsterdam
- job 2268: Belgrade, Amsterdam, Berlin · none
- job 3551: Madrid, Munich · Munich
- job 3957: Munich, London · Munich
- job 5689: Paris, Levallois-Perret · Paris
- job 5722: Berlin · none
- job 8268: Barcelona, Frankfurt, Ahmedabad, Shanghai, Taipei · Barcelona, Frankfurt
- job 8802: Saint-Ouen-sur-Seine · none
- job 8836: Paris, Boulogne-Billancourt · Paris
- job 11321: Paris, Zurich, Warsaw, London · London, Paris
- job 11418: Paris, Amsterdam, Linz, Munich, London · London, Munich, Paris, Amsterdam

### Languages (22)

- job 3551: de, en · de
- job 4375: en, nl · nl
- job 4426: fr, en · none
- job 4671: en, fr · none
- job 5645: de, en · none
- job 5689: fr, en · none
- job 5750: en · none
- job 5910: es, en · es
- job 5912: de, en · de
- job 6144: nl, en · none
- job 6560: fr, en · none
- job 8214: nl, en · none
- job 8215: nl, en · nl
- job 8268: en · none
- job 8277: de · none
- job 8726: en · none
- job 8836: fr, en · fr
- job 9003: de, en · none
- job 9056: de · none
- job 9620: en, de · none
- job 9981: en · none
- job 10390: fr, en · en

### Stack (32)

- job 1394: Kubernetes · none
- job 1658: Cloudflare · none
- job 2267: SQL, Python · none
- job 2268: SQL, Python · none
- job 2392: Python, Java, C++ · none
- job 2397: Python, Java, C++ · none
- job 3551: Python, SQL, PQL, Celonis, LangChain, pandas, Pydantic, scikit-learn, PyTorch, LlamaIndex, SAP, Oracle · none
- job 4671: Salesforce · none
- job 5428: LinkedIn Sales Navigator, Demandbase, Sumble · none
- job 5645: Tableau, Canva, WordPress · none
- job 5689: WordPress, Google Search Console, Ahrefs · none
- job 5722: Braze, HubSpot, Salesforce, HTML, SQL · none
- job 5750: Okta, Jamf, Jira · none
- job 5912: Salesforce · none
- job 6014: Figma, Cursor, Claude Code · none
- job 6435: Java, Go, TypeScript, React, Redux, Cassandra, Spark, Elasticsearch, Gradle, Webpack, GitHub, C++, Python, JavaScript · none
- job 6451: Java, Scala, Rust, Python, Apache Spark, Apache DataFusion, Apache Iceberg, Apache Comet, Velox, Apache Arrow, Apache Parquet, C++, C, Gradle, Cargo, GitHub · none
- job 6560: SQL · none
- job 6688: SQL, Amplitude, Google Analytics, Mixpanel · none
- job 7913: C#, .NET, React, TypeScript, PostgreSQL, Google Cloud, Docker, Kubernetes, Terraform, RabbitMQ, CircleCI · none
- job 8213: HubSpot, Aircall, Claude · none
- job 8707: Claude, Codex, Linux, ChatGPT · none
- job 8726: Salesforce, LinkedIn Sales Navigator, Lemlist, Claude · none
- job 8817: Google Analytics, Google Search Console · none
- job 9003: Salesforce, Make · none
- job 9620: n8n · none
- job 10322: Docker, Python, Bash, Git, Linux, GitLab CI, GitHub Actions, CMake, Ansible, Terraform · none
- job 10358: Jira, Confluence, Appian, UiPath · none
- job 10562: Git, PostgreSQL, Redis · none
- job 11321: Python, PyTorch, TensorFlow, Git, Linux · none
- job 11399: Python, JavaScript · none
- job 11418: Python, Linux, OpenFOAM, LS-DYNA, COMSOL, Abaqus, Fluent, STAR-CCM+, PowerFlow, NekRS, TAU, CODA, JaxFluids · none

### Grad years (6)

- job 1394: 2027 · not stated
- job 2268: 2027-2028 · not stated
- job 2392: 2027-2028 · not stated
- job 2397: 2026-2027 · not stated
- job 6435: 2028 · not stated
- job 6451: 2028 · not stated

### Visa (3)

- job 4671: no · not_stated
- job 6560: no · not_stated
- job 8707: no · not_stated
