# Prompt llama-3.3-70b-v3 on the dev set

`python3 evals/score.py --prompt llama-3.3-70b-v3 --split dev`: 50 labels (`evals/data/labels.jsonl`, guide version 2) against llama-3.3-70b-v3's stored answers. Comparison rules: `evals/compare.py`. The stack isn't filtered: items the guide leaves out count against the model. No failed reads.

Accuracy is the share of listings where the whole field matches the label. For the list fields, precision is the share of the model's items that are in the label, and recall the share of the label's items the model found. A failed read adds the label's items to recall's count and none to precision's.

| Field | Accuracy | Precision | Recall |
|---|---|---|---|
| Level | 98% (49/50) |  |  |
| Role family | 92% (46/50) |  |  |
| Cities | 96% (48/50) | 99% (69/70) | 99% (69/70) |
| Languages | 92% (46/50) | 93% (52/56) | 100% (52/52) |
| Stack | 56% (28/50) | 81% (118/145) | 81% (118/145) |
| Grad years | 98% (49/50) |  |  |
| Visa | 94% (47/50) |  |  |

Target (build plan): at least 90% on level and role family. Met. A dev set is for comparing prompts: the target counts on the test set.

## By listing language and by country

Accuracy per group, with listings right / listings in the group. The language is the one the listing is written in (the label's); the country is the listing's in the sample. A group under 20 listings is marked "too small": one listing moves its score by more than 5 points, so it can't be compared with the other groups or between prompts.

### By listing language

| Field | en (42) | de (5, too small) | fr (3, too small) |
|---|---|---|---|
| Level | 98% (41/42) | 100% (5/5) | 100% (3/3) |
| Role family | 93% (39/42) | 100% (5/5) | 67% (2/3) |
| Cities | 95% (40/42) | 100% (5/5) | 100% (3/3) |
| Languages | 93% (39/42) | 100% (5/5) | 67% (2/3) |
| Stack | 60% (25/42) | 40% (2/5) | 33% (1/3) |
| Grad years | 98% (41/42) | 100% (5/5) | 100% (3/3) |
| Visa | 93% (39/42) | 100% (5/5) | 100% (3/3) |

### By country

| Field | DE (10, too small) | ES (10, too small) | FR (10, too small) | GB (10, too small) | NL (10, too small) |
|---|---|---|---|---|---|
| Level | 90% (9/10) | 100% (10/10) | 100% (10/10) | 100% (10/10) | 100% (10/10) |
| Role family | 90% (9/10) | 90% (9/10) | 90% (9/10) | 90% (9/10) | 100% (10/10) |
| Cities | 100% (10/10) | 100% (10/10) | 90% (9/10) | 90% (9/10) | 100% (10/10) |
| Languages | 100% (10/10) | 70% (7/10) | 90% (9/10) | 100% (10/10) | 100% (10/10) |
| Stack | 70% (7/10) | 50% (5/10) | 50% (5/10) | 40% (4/10) | 70% (7/10) |
| Grad years | 100% (10/10) | 100% (10/10) | 100% (10/10) | 90% (9/10) | 100% (10/10) |
| Visa | 90% (9/10) | 90% (9/10) | 90% (9/10) | 100% (10/10) | 100% (10/10) |

## Misses

Label, then llama-3.3-70b-v3's answer.

### Level (1)

- job 5912: junior · other

### Role family (4)

- job 5689: growth_gtm · other
- job 5750: other · swe
- job 8815: growth_gtm · other
- job 9981: growth_gtm · product

### Cities (2)

- job 8836: Paris, Boulogne-Billancourt · Paris
- job 10562: none · Remote

### Languages (4)

- job 1394: none · en
- job 5428: en · en, es
- job 8726: en · en, fr
- job 8815: nl · nl, en

### Stack (22)

- job 1394: Kubernetes · Kubernetes, AI
- job 1658: Cloudflare · none
- job 2268: SQL, Python · SQL, Python, AI
- job 3551: Python, SQL, PQL, Celonis, LangChain, pandas, Pydantic, scikit-learn, PyTorch, LlamaIndex, SAP, Oracle · Python, SQL, PQL, LangChain, pandas, pydantic, sklearn, PyTorch, Databricks, Microsoft
- job 4426: none · Excel, G-Sheets
- job 4671: Salesforce · Salesforce, AI
- job 5750: Okta, Jamf, Jira · Google Workspace, Okta, Jamf, Slack, Jira
- job 6014: Figma, Cursor, Claude Code · Figma, AI-driven tools
- job 6435: Java, Go, TypeScript, React, Redux, Cassandra, Spark, Elasticsearch, Gradle, Webpack, GitHub, C++, Python, JavaScript · Java, Go, Typescript, Cassandra, Spark, Elasticsearch, React, Redux, Gradle, Webpack, GitHub
- job 6451: Java, Scala, Rust, Python, Apache Spark, Apache DataFusion, Apache Iceberg, Apache Comet, Velox, Apache Arrow, Apache Parquet, C++, C, Gradle, Cargo, GitHub · Java, Scala, Rust, Python, Apache Spark, Apache DataFusion, Apache Iceberg, Apache Arrow, Apache Parquet
- job 6688: SQL, Amplitude, Google Analytics, Mixpanel · SQL, Amplitude, GA4, Mixpanel
- job 7913: C#, .NET, React, TypeScript, PostgreSQL, Google Cloud, Docker, Kubernetes, Terraform, RabbitMQ, CircleCI · C#, React, TypeScript, PostgreSQL, Google Cloud Platform, Docker, Kubernetes, Terraform, RabbitMQ, CircleCI
- job 8213: HubSpot, Aircall, Claude · HubSpot, Aircall, Claude, Notion, G-Suite
- job 8277: none · Excel, CRM
- job 8707: Claude, Codex, Linux, ChatGPT · AI, Linux, Cloud
- job 8726: Salesforce, LinkedIn Sales Navigator, Lemlist, Claude · Salesforce, LinkedIn Sales Navigator, Google Sheets, Excel, Lemlist, Claude
- job 8817: Google Analytics, Google Search Console · none
- job 9003: Salesforce, Make · Excel, Google Sheets, Make, Salesforce
- job 9620: n8n · n8n, LinkedIn
- job 10358: Jira, Confluence, Appian, UiPath · Jira, Confluence, Appian, UiPath, Agile, Scrum
- job 10562: Git, PostgreSQL, Redis · Git, PostgreSQL, Redis, AI
- job 11418: Python, Linux, OpenFOAM, LS-DYNA, COMSOL, Abaqus, Fluent, STAR-CCM+, PowerFlow, NekRS, TAU, CODA, JaxFluids · Python, Linux, OpenFOAM, LS-DYNA, COMSOL, Abaqus, Fluent, STAR-CCM+, PowerFlow, NekRS, Tau/CODA, JaxFluids

### Grad years (1)

- job 6014: not stated · 2027

### Visa (3)

- job 3957: not_stated · yes
- job 4671: no · not_stated
- job 6560: no · not_stated
