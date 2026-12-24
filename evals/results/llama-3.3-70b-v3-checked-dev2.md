# Prompt llama-3.3-70b-v3-checked on the dev2 set

`python3 evals/score.py --prompt llama-3.3-70b-v3-checked --split dev2`: 49 labels (`evals/data/labels.jsonl`, guide version 2) against llama-3.3-70b-v3-checked's stored answers. Comparison rules: `evals/compare.py`. The stack isn't filtered: items the guide leaves out count against the model. No failed reads.

Accuracy is the share of listings where the whole field matches the label. For the list fields, precision is the share of the model's items that are in the label, and recall the share of the label's items the model found. A failed read adds the label's items to recall's count and none to precision's.

| Field | Accuracy | Precision | Recall |
|---|---|---|---|
| Level | 96% (47/49) |  |  |
| Role family | 82% (40/49) |  |  |
| Cities | 96% (47/49) | 97% (60/62) | 98% (60/61) |
| Languages | 100% (49/49) | 100% (61/61) | 100% (61/61) |
| Stack | 55% (27/49) | 83% (130/157) | 80% (130/163) |
| Grad years | 100% (49/49) |  |  |
| Visa | 96% (47/49) |  |  |

Target (build plan): at least 90% on level and role family. Met on: Level. A dev set is for comparing prompts: the target counts on the test set.

## By listing language and by country

Accuracy per group, with listings right / listings in the group. The language is the one the listing is written in (the label's); the country is the listing's in the sample. A group under 20 listings is marked "too small": one listing moves its score by more than 5 points, so it can't be compared with the other groups or between prompts.

### By listing language

| Field | en (36) | de (12, too small) | fr (1, too small) |
|---|---|---|---|
| Level | 94% (34/36) | 100% (12/12) | 100% (1/1) |
| Role family | 78% (28/36) | 92% (11/12) | 100% (1/1) |
| Cities | 97% (35/36) | 92% (11/12) | 100% (1/1) |
| Languages | 100% (36/36) | 100% (12/12) | 100% (1/1) |
| Stack | 50% (18/36) | 67% (8/12) | 100% (1/1) |
| Grad years | 100% (36/36) | 100% (12/12) | 100% (1/1) |
| Visa | 94% (34/36) | 100% (12/12) | 100% (1/1) |

### By country

| Field | DE (25) | FR (16, too small) | ES (4, too small) | GB (3, too small) | NL (1, too small) |
|---|---|---|---|---|---|
| Level | 96% (24/25) | 94% (15/16) | 100% (4/4) | 100% (3/3) | 100% (1/1) |
| Role family | 76% (19/25) | 88% (14/16) | 75% (3/4) | 100% (3/3) | 100% (1/1) |
| Cities | 96% (24/25) | 94% (15/16) | 100% (4/4) | 100% (3/3) | 100% (1/1) |
| Languages | 100% (25/25) | 100% (16/16) | 100% (4/4) | 100% (3/3) | 100% (1/1) |
| Stack | 64% (16/25) | 50% (8/16) | 0% (0/4) | 67% (2/3) | 100% (1/1) |
| Grad years | 100% (25/25) | 100% (16/16) | 100% (4/4) | 100% (3/3) | 100% (1/1) |
| Visa | 100% (25/25) | 100% (16/16) | 75% (3/4) | 67% (2/3) | 100% (1/1) |

## Misses

Label, then llama-3.3-70b-v3-checked's answer.

### Level (2)

- job 5921: junior · other
- job 8737: other · junior

### Role family (9)

- job 3547: fde_solutions · ai
- job 5921: growth_gtm · fde_solutions
- job 8373: growth_gtm · other
- job 8759: other · ai
- job 8842: other · swe
- job 9378: growth_gtm · other
- job 9998: other · ai
- job 11602: other · swe
- job 11786: growth_gtm · ai

### Cities (2)

- job 5640: Paris, Levallois-Perret · Paris, Levallois
- job 9040: none · Munich

### Languages (0)

None.

### Stack (22)

- job 3547: Python, SQL, PQL, LangChain, pandas, pydantic, scikit-learn, PyTorch, LlamaIndex, SAP, Oracle, Celonis · Python, SQL, PQL, LangChain, pandas, pydantic, sklearn, PyTorch, Databricks, Microsoft
- job 3600: Articulate Rise, Thought Industries, Transifex, Smartling, GlobalLink, SDLX · none
- job 3765: Greenhouse, Workday, Make · none
- job 5640: Rails, TypeScript, Java, Python, Kotlin, Swift, React Native, Claude Code · Rails, TypeScript, Java, Python, Kotlin, Swift, React Native
- job 5715: Canva, WordPress · Canva, WordPress, KI
- job 6259: Java, Python, Bash, JavaScript, Go, Foundry, Apollo · Java, Python, Bash, JavaScript, Go
- job 6604: Python, Airflow, Snowflake, AWS, Google Cloud, Metabase, Terraform, dbt, SQL · Python, Airflow, Snowflake, AWS, GCP, Metabase, Terraform, dbt
- job 8457: SQL · none
- job 8696: Looker, HubSpot, Google Ads, Meta Ads, TikTok Ads, Zapier, n8n · Google Ads, Meta Ads, Tiktok Ads, Looker, Hubspot, Claude, Zapier, n8n
- job 8737: React, TypeScript, Tailwind CSS, Jest, Salesforce · React, TypeScript, CSS, Tailwind CSS, Jest, Salesforce
- job 8759: Python, SQL, Git, Claude, Claude Code, Cursor, MCP, Linear, Salesforce, HubSpot · Python, SQL, JSON, Git, APIs
- job 8842: none · Google Workspace
- job 9378: ContentStack, Confluence, Miro · Slack, Confluence, Miro, ContentStack
- job 9488: SQL · Excel, PowerPoint, SQL, BI-Tools, ChatGPT, Gemini, Claude
- job 9971: Python, SQL, DATEV, HubSpot · Excel, Google Sheets, Python, SQL, AI tools, HubSpot, DATEV, BI tools
- job 9985: ROS2, Zenoh · ROS2, Zenoh, Python
- job 10106: Greenhouse · LinkedIn, Greenhouse
- job 11602: SysML, Capella, Python, DOORS, Jama, Polarion · SysML, Capella, Python
- job 11703: Salesforce · Salesforce, AI
- job 11775: Python, SQL, dbt, Airflow, BigQuery, Google Cloud, Terraform, Cloud Run, Cloud Composer, Fivetran, Hightouch, Elementary, Git, Salesforce, NetSuite, Gong · Google Cloud Platform, Terraform, BigQuery, Cloud Run, Cloud Composer, dbt, Fivetran, Hightouch, Elementary, Python, Salesforce, NetSuite, Slack, Git, Airflow
- job 11786: Canva, Figma · AI
- job 11807: n8n, Metabase, SQL, Python, Zapier · Google Sheets, Metabase, n8n, SQL, Excel, Python, Zapier

### Grad years (0)

None.

### Visa (2)

- job 6259: no · not_stated
- job 11703: no · not_stated
