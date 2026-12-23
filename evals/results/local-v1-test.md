# Prompt local-v1 on the test set

`python3 evals/score.py --prompt local-v1 --split test`: 124 labels (`evals/data/labels.jsonl`, guide version 2) against local-v1's stored answers. Comparison rules: `evals/compare.py`. The stack isn't filtered: items the guide leaves out count against the model. No failed reads.

Accuracy is the share of listings where the whole field matches the label. For the list fields, precision is the share of the model's items that are in the label, and recall the share of the label's items the model found. A failed read adds the label's items to recall's count and none to precision's.

| Field | Accuracy | Precision | Recall |
|---|---|---|---|
| Level | 85% (106/124) |  |  |
| Role family | 81% (100/124) |  |  |
| Cities | 77% (96/124) | 100% (121/121) | 78% (121/155) |
| Languages | 49% (61/124) | 98% (58/59) | 39% (58/148) |
| Stack | 46% (57/124) | – (0/0) | 0% (0/321) |
| Grad years | 94% (116/124) |  |  |
| Visa | 88% (109/124) |  |  |

Target (build plan): at least 90% on level and role family. Met on: neither.

## By listing language and by country

Accuracy per group, with listings right / listings in the group. The language is the one the listing is written in (the label's); the country is the listing's in the sample. A group under 20 listings is marked "too small": one listing moves its score by more than 5 points, so it can't be compared with the other groups or between prompts.

### By listing language

| Field | en (89) | de (21) | fr (14, too small) |
|---|---|---|---|
| Level | 89% (79/89) | 76% (16/21) | 79% (11/14) |
| Role family | 79% (70/89) | 86% (18/21) | 86% (12/14) |
| Cities | 76% (68/89) | 81% (17/21) | 79% (11/14) |
| Languages | 63% (56/89) | 10% (2/21) | 21% (3/14) |
| Stack | 42% (37/89) | 57% (12/21) | 57% (8/14) |
| Grad years | 91% (81/89) | 100% (21/21) | 100% (14/14) |
| Visa | 83% (74/89) | 100% (21/21) | 100% (14/14) |

### By country

| Field | DE (40) | FR (40) | GB (18, too small) | ES (15, too small) | NL (11, too small) |
|---|---|---|---|---|---|
| Level | 88% (35/40) | 85% (34/40) | 89% (16/18) | 73% (11/15) | 91% (10/11) |
| Role family | 88% (35/40) | 75% (30/40) | 83% (15/18) | 80% (12/15) | 73% (8/11) |
| Cities | 72% (29/40) | 85% (34/40) | 83% (15/18) | 80% (12/15) | 55% (6/11) |
| Languages | 35% (14/40) | 42% (17/40) | 94% (17/18) | 33% (5/15) | 73% (8/11) |
| Stack | 58% (23/40) | 50% (20/40) | 22% (4/18) | 40% (6/15) | 36% (4/11) |
| Grad years | 100% (40/40) | 98% (39/40) | 78% (14/18) | 93% (14/15) | 82% (9/11) |
| Visa | 95% (38/40) | 90% (36/40) | 61% (11/18) | 100% (15/15) | 82% (9/11) |

## Misses

Label, then local-v1's answer.

### Level (18)

- job 375: junior · other
- job 5429: junior · other
- job 5710: junior · other
- job 6053: junior · other
- job 6500: junior · other
- job 6502: junior · other
- job 6526: junior · other
- job 6565: junior · other
- job 7889: junior · other
- job 7920: junior · other
- job 8271: junior · other
- job 8336: junior · other
- job 8722: junior · other
- job 9621: junior · other
- job 9640: junior · other
- job 9836: junior · other
- job 10256: junior · other
- job 11605: junior · other

### Role family (24)

- job 1069: ai · other
- job 3597: growth_gtm · fde_solutions
- job 4269: data · other
- job 4335: other · swe
- job 5629: growth_gtm · other
- job 5887: ai · other
- job 6453: swe · ai
- job 6526: growth_gtm · swe
- job 6553: growth_gtm · other
- job 6557: data · growth_gtm
- job 7888: ai · data
- job 7889: fde_solutions · ai
- job 8409: swe · other
- job 8411: other · growth_gtm
- job 8652: growth_gtm · other
- job 8803: ai · data
- job 8814: growth_gtm · other
- job 8816: growth_gtm · other
- job 9052: other · ai
- job 9216: swe · other
- job 9640: other · growth_gtm
- job 10010: growth_gtm · other
- job 10396: growth_gtm · other
- job 11261: ai · other

### Cities (28)

- job 2270: Amsterdam, Berlin, Belgrade · Amsterdam
- job 2271: Belgrade, Amsterdam, Berlin · none
- job 3548: Munich, Madrid · Munich
- job 3555: Madrid, Tokyo · Madrid
- job 3597: Paris, Madrid · Paris
- job 4333: Bleiswijk · none
- job 4334: Derby · none
- job 4335: Bleiswijk · none
- job 5639: Paris, Levallois-Perret · Paris
- job 5643: Paris, Levallois-Perret · Paris
- job 5669: Paris, Levallois-Perret · Paris
- job 5725: Berlin · none
- job 5726: Berlin · none
- job 5727: Berlin · none
- job 5746: Berlin · none
- job 5887: London, Vancouver, Sunnyvale · London
- job 8801: Saint-Ouen-sur-Seine · none
- job 8803: Saint-Ouen-sur-Seine · none
- job 8862: Stuttgart, Frankfurt · none
- job 9027: Munich · none
- job 9211: Parsdorf · none
- job 9216: Parsdorf · none
- job 9530: Wallingford · none
- job 9623: Cologne, Munich · Cologne
- job 9875: Frankfurt, Freiburg · Frankfurt
- job 10308: Parsdorf · none
- job 10366: Barcelona, Berlin, Bucharest, Vienna · Barcelona, Berlin
- job 11420: Paris, Amsterdam, Linz, Munich, London · London, Munich, Paris, Amsterdam

### Languages (63)

- job 3548: de, en · de
- job 3555: ja, en · none
- job 3595: en · none
- job 3596: en · none
- job 3597: en, fr · en
- job 3762: en · none
- job 4269: fr, en · none
- job 4335: en, nl · en
- job 5429: de, en · de
- job 5615: de · none
- job 5628: de, en · none
- job 5629: de, en · none
- job 5639: en · none
- job 5643: fr, en · none
- job 5710: fr, en · none
- job 5727: en, es, pt · en
- job 5962: fr, en · none
- job 6500: fr, en · none
- job 6502: fr, en · none
- job 6526: fr, en · fr
- job 6542: de, en · de
- job 6553: fr, en · en
- job 6557: en · none
- job 6659: fr, en · none
- job 6693: en · none
- job 7889: fr, en · none
- job 8236: fr, en · none
- job 8271: de, en · none
- job 8273: de, en · none
- job 8336: en · none
- job 8416: en · none
- job 8417: en · none
- job 8458: en · none
- job 8611: de, en · none
- job 8652: en, fr · none
- job 8674: en · none
- job 8691: en · none
- job 8727: en · none
- job 8778: it · fr
- job 8801: en · none
- job 8816: no · none
- job 8862: de, en · none
- job 8931: de · none
- job 9027: de, en · none
- job 9052: de, en · none
- job 9211: de, en · de
- job 9285: de, en · de
- job 9480: de, en · none
- job 9589: de, en · de
- job 9621: de, en · de
- job 9622: de, en · en
- job 9623: de, en · de
- job 9632: de, en · none
- job 9640: de, en · none
- job 9836: de, en · none
- job 9931: de, en · none
- job 9966: de, en · de
- job 10149: de, en · de
- job 10396: en, fr · none
- job 10435: fr, en · fr
- job 10473: fr, en · en
- job 11543: fr, en · fr
- job 11605: en, de · none

### Stack (67)

- job 375: gRPC, GraphQL, Docker, Kubernetes, AWS · none
- job 820: Ruby, Java, JavaScript, Go, Scala · none
- job 834: Java, Ruby, JavaScript, Scala, Go · none
- job 1395: Kubernetes · none
- job 1961: TypeScript, JavaScript, Go, Rust, C, C++, Python · none
- job 2270: SQL, Python · none
- job 2271: SQL, Python · none
- job 2395: Python, Java, C++ · none
- job 3548: Python, SQL, PQL, LangChain, pandas, pydantic, scikit-learn, PyTorch, LlamaIndex, SAP, Oracle · none
- job 3555: Python, SQL, PQL, Celonis, PyTorch, LangChain, pandas, pydantic, scikit-learn, LlamaIndex, SAP, Oracle · none
- job 3596: Python, SQL, Salesforce, Monday.com, n8n, Zapier, Make · none
- job 3597: SQL, Celonis · none
- job 3762: Salesforce · none
- job 3923: Python, PyTorch, Rust, C++ · none
- job 4269: SQL · none
- job 4824: C++, JavaScript, Python, Java, GitHub Copilot, ChatGPT, Claude · none
- job 5429: LinkedIn Sales Navigator, Demandbase, Sumble · none
- job 5615: Salesforce · none
- job 5628: Salesforce · none
- job 5629: Salesforce · none
- job 5639: Asana, Meta Business Suite, Hootsuite, Adobe Creative Suite, Figma, Canva, CapCut · none
- job 5643: WordPress, Claude, Gemini, ChatGPT · none
- job 5710: Workday, PeopleDoc, SIIT · none
- job 5887: Python, PyTorch · none
- job 6117: Python, Java, Kotlin, SQL · none
- job 6119: Go, Ruby, Python, Scala, Ruby on Rails, Rust, PostgreSQL, MySQL · none
- job 6294: Python, Java, C++, TypeScript, JavaScript · none
- job 6453: Java, Python, C++, Go, Rust, JavaScript · none
- job 6458: Java, Go, TypeScript, React, Redux, Cassandra, Spark, Elasticsearch, Gradle, GitHub, C++, Python, JavaScript · none
- job 6500: Salesforce, Aircall, Modjo · none
- job 6553: Claude · none
- job 6557: SQL, Python, JavaScript, Salesforce, Segment, Braze · none
- job 7888: Python, LangGraph, LangSmith, Google Cloud, Docker, Kubernetes, PostgreSQL, CircleCI · none
- job 7889: Pigment, Anaplan, Adaptive Planning, Board, Power BI, Tableau, SQL · none
- job 7920: n8n, Zapier, Make, Workato, Power Automate, Python, SQL, JavaScript, Pigment, HiBob, Lever · none
- job 8336: Figma · none
- job 8411: n8n, Make, Zapier, SQL, Python · none
- job 8414: HubSpot, RevenueHero, Fathom · none
- job 8416: HubSpot, RevenueHero, Fathom · none
- job 8417: HubSpot, RevenueHero, Fathom · none
- job 8611: Salesforce · none
- job 8674: TypeScript, Node.js, Ruby on Rails, Vue.js, React, React Native, PostgreSQL, DynamoDB, AWS, SQL, Jest, RSpec · none
- job 8720: HubSpot, Clay, PhantomBuster, LinkedIn Sales Navigator, lemlist, CapCut, Premiere Pro, DaVinci Resolve, After Effects, Figma, Canva, Python · none
- job 8722: HubSpot · none
- job 8727: PlayPlay, lemlist, LinkedIn Sales Navigator, Claude · none
- job 8778: SQL · none
- job 8801: Python, R, Benchling, SnapGene · none
- job 8803: Python, PyTorch, SAM, DINO, CVAT, Benchling, Linux, Git, Docker, Codex, Claude Code · none
- job 8839: CapCut, Canva · none
- job 9027: Zendesk · none
- job 9052: Zendesk, CloudTalk, Claude, Make, HubSpot · none
- job 9211: Confluence, Jira, Canva, Figma · none
- job 9216: Python, Git, SQL, Jama, Polarion, Cameo, Capella, Enterprise Architect, DOORS, Flow · none
- job 9290: Python, Siemens NX · none
- job 9314: Python, TypeScript, JavaScript, React, Vue.js, Git, Linux, Docker, Claude Code, Cursor · none
- job 9331: Siemens NX, Ansys CFX, Ansys Mechanical, Ansys Thermal · none
- job 9480: Salesforce, SAP, SQL, Claude, ChatGPT, Copilot · none
- job 9530: HubSpot · none
- job 9589: Figma, Darkroom · none
- job 9836: Salesforce, Salesloft, Outreach, LinkedIn Sales Navigator · none
- job 9881: Claude Code, Cursor, HubSpot, Google Analytics, Mixpanel, JavaScript, HTML, Claude, n8n, Webflow, Figma, Linear, GitHub, Asana · none
- job 9931: Microsoft Dynamics 365 Business Central · none
- job 10010: HubSpot · none
- job 10361: Python, SQL, AWS, Google Cloud, Azure · none
- job 11214: Ashby · none
- job 11261: PyTorch, JAX, Python · none
- job 11420: Python, Linux, OpenFOAM, SU2, FreeCAD, OpenCourant, SolidWorks, CATIA, Fluent, Abaqus, LS-DYNA, STAR-CCM+, Cadence, Synopsys, Siemens EDA · none

### Grad years (8)

- job 834: 2027 · not stated
- job 1069: 2027 · not stated
- job 2270: 2026-2027 · not stated
- job 2271: 2026-2027 · not stated
- job 2395: 2027-2028 · not stated
- job 6117: 2028 · not stated
- job 6119: 2025-2026 · not stated
- job 6294: 2028 · not stated

### Visa (15)

- job 4333: no · not_stated
- job 4334: no · not_stated
- job 5887: yes · not_stated
- job 6117: no · not_stated
- job 6119: no · not_stated
- job 8411: no · not_stated
- job 9285: yes · not_stated
- job 9290: yes · not_stated
- job 9314: yes · not_stated
- job 9331: yes · not_stated
- job 9410: no · not_stated
- job 9530: no · not_stated
- job 10396: no · not_stated
- job 10473: no · not_stated
- job 11261: no · not_stated
