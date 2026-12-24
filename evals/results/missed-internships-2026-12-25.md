# Which internships do we miss? (25 December 2026)

**Result:** the public list has 746 tech roles in our five countries. We show 223 of them, 30%. Most of the rest, 382, are on one job system that blocks our bot: SmartRecruiters.

**Of the boards we do read, we miss nothing.** Every role on the list that sits on one of them is on the site today.

| Why | Roles | Share |
| --- | ---: | ---: |
| On our site today | 223 | 30% |
| On SmartRecruiters, which we can't read | 382 | 51% |
| Company not in our list, on a system we read | 116 | 16% |
| Board not found by guessing its name | 7 | 1% |
| Company in our list, on another board | 6 | 1% |
| Already closed | 5 | 1% |
| On Workday, which we can't read | 4 | 1% |
| The same job on a second board | 2 | 0% |
| Our reader doesn't know the town | 1 | 0% |
| **Total** | **746** | |

## What this means

1. **More companies help, but less than before.** The 116 roles come from 69 companies. By our own rules, 56 of the roles are core tech. For comparison, the last batch brought about 202.
2. **SmartRecruiters is the big gap.** Its 382 roles come from 85 boards. Read by title alone, about 244 look like core tech. The largest are Sopra Steria (65), Bosch (56), Wavestone (47), ALTEN (32) and SAP (18), mostly in France (211) and Germany (137). Its robots.txt shuts out every bot except LinkedIn's (decisions.md, 16 December), so the only honest way in is to ask SmartRecruiters or the companies for permission. That is Juan's decision.
3. **Workday barely matters here:** 4 roles, from ING and AstraZeneca. The list may cover Workday badly, so this doesn't settle A25.
4. **Two companies need a correction, not an addition:**
   - **Artefact** has a second Greenhouse board, `artefactjobs`, with its internships. We read only `artefact`. Six core tech roles are open there.
   - **Epsor** has moved from SmartRecruiters to Teamtailor (board `epsor`), so we can read it now.

## Companies worth adding

Each has at least one core tech role open today, counted with the site's own rules on its public feed on 25 December.

| Company | Country of those roles | System | Board | Core tech roles |
| --- | --- | --- | --- | ---: |
| elunic | Germany | Teamtailor | `elunic` | 6 |
| ALL IN GROUP (myposter) | Germany | Recruitee | `allingroup` | 5 |
| TRUSTEQ | Germany | Personio | `trusteq-gmbh` | 4 |
| Quantum-Systems (drones, also military) | Germany | Recruitee | `quantumsystemsgmbh` | 4 |
| ABRIO | Germany | Recruitee | `abriogmbh` | 3 |
| Almond | France | Teamtailor | `almond` | 3 |
| ATEME | France | Teamtailor | `ateme` | 3 |
| Blue Ocean Entertainment | Germany | Personio | `blue-ocean-entertainment-ag` | 3 |
| Acturis | UK | Recruitee | `acturis` | 2 |
| Agence du Numérique en Santé | France | Recruitee | `ans` | 2 |
| Ascom | Germany, Netherlands | Teamtailor | `ascom` | 2 |
| GESIS (one is a postdoc) | Germany | Personio | `gesis` | 2 |
| Openclaims | Netherlands | Recruitee | `openclaims` | 2 |
| the nu company | Germany | Personio | `the-nu-company-gmbh` | 2 |
| TYTAN Technologies (defence) | Germany | Recruitee | `tytantechnologiesgmbh` | 2 |
| AKQA | France | Greenhouse | `akqa` | 1 |
| Aptura | UK | Ashby | `aptura` | 1 |
| Bredin Prat | France | Recruitee | `bredinprat` | 1 |
| CRMA Aero Repair | France | Teamtailor | `crmaaerorepair` | 1 |
| Esri | Spain | Greenhouse | `esri` | 1 |
| Etam | France | Teamtailor | `etam` | 1 |
| Exponential Security Labs | Germany, UK | Ashby | `exponential` | 1 |
| Fichorga | France | Teamtailor | `fichorga` | 1 |
| Matchlab | Netherlands | Recruitee | `matchlab` | 1 |
| Meteoria | France | Recruitee | `meteoria` | 1 |
| Mismo | France | Recruitee | `mismo` | 1 |
| Moore MKW | Netherlands | Recruitee | `mooremkw` | 1 |
| Neptune North | UK | Greenhouse | `neptunenorth` | 1 |
| PQShield | UK | Greenhouse | `pqshield` | 1 |
| Project A Services (A11) | Germany | Greenhouse | `projectaservicesgmbhcokg` | 1 |
| Sinus | Germany | Personio | `sinus-bfk` | 1 |
| UNS | Netherlands | Recruitee | `unstudio` | 1 |

That is 32 companies and 61 roles. Before one goes into `data/companies.csv`, `npm run check-boards` still has to confirm that the board is really the company's.

**Left out:**
- CESI, Institut Mines-Télécom and École navale (schools with research placements), Fanvue (mostly adult content) and Clera (a recruiter that posts other companies' jobs), as in batch 5.
- Cordes Consulting, SMAI Solutions and DCF Verlag: small firms whose boards are nearly all entry-level sales and office ads.
- Zynga: its internships in our countries are Socialpoint's, which we already read.
- ee technik: its one counted role is programming machine controls, not software.

Another 29 companies have something on the list, but no open role that our rules call core tech. Some hire students in tech every year, such as Ekimetrics (data science), Man Group and Marshall Wace (quant research), IONOS (IT support) and Fiducial (robotics). They fit A11 and A12, which accept a company for a role in the past year.

## What our rules would misread

These titles are on the list. If we read their boards, the rules in `lib/extract/local.ts` would file them wrongly:

- **French "logiciel"** isn't read as software: "Ingénieur(e) Logiciel C++" at ATEME and "Stage logiciel" at MILLIADES would count as "other".
- **"Programmer"** isn't either: "Graphics Programmer Internship" at Larian Studios.
- **French "cybersécurité" and "cloud security"** count as "other", though "cybersecurity" counts as software: Almond, Ekium.
- **"(early career)", "Masterarbeit" and "Traineeship"** don't count as early-career: Parallel, TRUSTEQ (five theses), ON2IT.
- **"Marketing effectiveness"** turns data science internships at Ekimetrics into sales roles.

And one in `lib/countries.ts`: **smaller German towns** aren't known. Personio gives only a town name, so Haeger Consulting in Bonn gets no country and wouldn't show at all. The same happens today to jobs in Bremen, Münster, Kassel, Augsburg or Göttingen. About ten early-career jobs are hidden because of it, none of them clearly core tech.

Nothing was changed. These are for Juan to turn into tasks, or not.

## How this was done

- **The list:** [europe-tech-internships-2027](https://github.com/wiks-sq/europe-tech-internships-2027) by wiks-sq, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), the version of 24 December (`9f74704`). Its rows are shortened here, and the reasons are ours. It has internships, working student jobs, graduate jobs, theses and a few apprenticeships.
- **Matching** was by the job's number or address, never by title, so a match is certain. A second look by company and title found no missed match.
- **Our side:** the 1,330 jobs in `public_jobs` at 0:08 on 25 December.
- **Missing companies:** each one's public feed was read once with the site's own reader and rules, after its robots.txt for Personio, Recruitee and Teamtailor. For companies on their own web address, the board name was guessed. No company website, SmartRecruiters or Workday page was opened.
- **Our "core tech" is narrower than the list's "tech":** hardware, IT support and quant research don't count.
- **One agent (Claude) did this.** Nobody has checked it.


## The roles we miss, except SmartRecruiters (141)

"Core tech" is what our own rules would make of the role today.

### Company not in our list, on a system we read (116)

| Title | Company | Country | System | Core tech |
| --- | --- | --- | --- | --- |
| Praktikum UX/UI Design | ABRIO | Germany | Recruitee | Product |
| Werkstudent UX/UI Design | ABRIO | Germany | Recruitee | Product |
| Graduate Integration Developer, Birmingham | Acturis | UK | Recruitee | Software |
| Stagiaire Assistant Product Owner – Santé.fr | Agence du Numérique en Santé | France | Recruitee | Product |
| Stagiaire Data Analyst – Reporting & Automatisation | Agence du Numérique en Santé | France | Recruitee | Data |
| Product Manager Intern | AKQA | France | Greenhouse | Product |
| Werkstudent Softwareentwicklung Backend | ALL IN GROUP | Germany | Recruitee | Software |
| Werkstudent Softwareentwicklung Frontend | ALL IN GROUP | Germany | Recruitee | Software |
| Werkstudent Softwareentwicklung Fullstack | ALL IN GROUP | Germany | Recruitee | Software |
| Robotics Engineering Intern | Almetra | Germany | Ashby | no |
| Stage - Cloud Security — Sécuriser un environnement cloud en continu, de la configuration à l’exploitation | Almond | France | Teamtailor | no |
| Stage - Cyber résilience – Définir la Minimum Viable Company et concevoir son socle numérique minimal de confiance | Almond | France | Teamtailor | no |
| Stage - Cybersouveraineté des infrastructures | Almond | France | Teamtailor | no |
| Stage - Ingénieur Transformation Digitale Avant-Vente Cyber | Almond | France | Teamtailor | no |
| Stage - Évaluation des modèles d’IA - Construire le benchmark Almond et un framework ML interne | Almond | France | Teamtailor | AI |
| AI Operations Intern | Aptura | UK | Ashby | AI |
| AI Business Improvement Intern/Praktikant - Pflichtpraktikum | Ascom | Germany | Teamtailor | AI |
| Stagiair Business Improvement & AI | Ascom | Netherlands | Teamtailor | AI |
| Praktikant*in IT Support | Asseco Solutions | Germany | Personio | no |
| Stage de fin d'études - Ingénieur(e) Backend (Go/Helm) | ATEME | France | Teamtailor | Software |
| Stage de fin d'études - Ingénieur(e) FullStack (Go/K8s/VueJS) | ATEME | France | Teamtailor | Software |
| Stage de fin d'études - Ingénieur(e) Fullstack (Go/VueJS/K8s) | ATEME | France | Teamtailor | Software |
| Stage de fin d'études - Ingénieur(e) Logiciel C++ | ATEME | France | Teamtailor | no |
| Stage de fin d'études - Ingénieur(e) Logiciel Go C++ AWS | ATEME | France | Teamtailor | no |
| Stage de fin d'études - Ingénieur(e) Logiciel Python/Go | ATEME | France | Teamtailor | no |
| Stage de fin d'études - Ingénieur(e) Systèmes & Réseaux | ATEME | France | Teamtailor | no |
| Praktikant im Produktmanagement (6 Monate / ab Februar 2027) | Blue Ocean Entertainment | Germany | Personio | Product |
| Praktikant im Produktmanagement International (6 Monate / ab Februar 2027) | Blue Ocean Entertainment | Germany | Personio | Product |
| Assistant Data Quality | BREDIN PRAT | France | Recruitee | Data |
| Stage M 2: Modélisation IA pour jumeau numérique industriel | CESI | France | Recruitee | AI |
| Stage Mise à jour de jumeaux numériques 3D Gaussian Splatting guidée par la cinématique d'un bras robotique pour le démantèlement FUSION | CESI | France | Recruitee | no |
| Stage Modernisation d’un robot Summit-XL Steel sous ROS 2, avec perception embarquée par IA, pour la navigation autonome en extérieur DRINEA | CESI | France | Recruitee | AI |
| Stage Perception et collaboration avec un robot parallèle à câbles (CDPR) centré sur l’humain EFFICIENCE COBRA | CESI | France | Recruitee | no |
| Stage Robotique en extérieur - Explorer les sols avec un géoradar BIOBELIX | CESI | France | Recruitee | no |
| Trainee IT-Systemintegrator No-Code / Low-Code – (Zapier, Make.com, n8n, AirTable etc.) | Cordes Consulting | Germany | Recruitee | no |
| Trainee No-Code / Low-Code Automatisierungsexperte – Vollzeit (Zapier, Make.com, n8n, AirTable etc.) | Cordes Consulting | Germany | Recruitee | no |
| Stage Bac +5: Ingénieur Data & Performance Industrielle | CRMA Aero Repair | France | Teamtailor | Data |
| Werkstudent IT – bis zu 20 Std./Woche | cuisyn | Germany | Recruitee | no |
| Trainee Developer / Programmierer für KI-Agenten | DCF Verlag | Germany | Recruitee | AI |
| [Paris] IT Support Intern (Jan 2027 start date) | Dedale Intelligence | France | Ashby | no |
| Werkstudent SPS-Programmierung | ee technik | Germany | Recruitee | no |
| 2027 Internship (6 Months) - Data Science & Marketing Effectiveness, London | Ekimetrics | UK | Lever | no |
| 2027 Summer Internship July to Dec (6 Months) - Data Science & Marketing Effectiveness, London | Ekimetrics | UK | Lever | no |
| Stage 2027 Business Data Scientist - Marketing effectivness | Ekimetrics | France | Lever | no |
| Werkstudent:in - Forward Deployed Engineer / eluna | elunic | Germany | Teamtailor | Solutions |
| Werkstudent:in AI Solutions | elunic | Germany | Teamtailor | AI |
| Werkstudent:in AI Tech Consultant | elunic | Germany | Teamtailor | AI |
| Werkstudent:in KI & Hardware: Kamerasysteme mit KI auslegen und selbst bauen | elunic | Germany | Teamtailor | AI |
| Werkstudent IT-Sicherheit | ENERVIE – Südwestfalen Energie und Wasser | Germany | Recruitee | no |
| Stage Operationeel Datamanagement | Ennatuurlijk | Netherlands | Recruitee | no |
| R&D Internship – Developer Technology | Esri | Spain | Greenhouse | Software |
| Assistant.e Gestionnaire Data et Export - Stage Mars 2027 | Etam | France | Teamtailor | Data |
| Research Intern - AI Security | Exponential Security Labs | Germany | Ashby | AI |
| Software Engineer (Intern) | Fanvue | UK | Ashby | Software |
| Alternant UX/UI Designer | Fichorga | France | Teamtailor | Product |
| Internship - 3D Graphics for Robotics | Fiducial | Netherlands | Ashby | no |
| Internship - 3D Vision for Robotics | Fiducial | Netherlands | Ashby | no |
| Internship - UAV Robotics/Mechatronics (Drone Prototyping, Integration & Field Testing) | Fiducial | Netherlands | Ashby | no |
| Werkstudent/in Hardware Engineering | Finetech | Germany | Personio | no |
| Working Student Soldering & PCB Assembly | FUTRUE Neurosciences | Germany | Ashby | no |
| Werkstudent Cloud Monitoring | GALVANY | Germany | Ashby | no |
| Studentische Hilfskraft, Team Data Science Methods (SHK-CSS-41) | Gesis | Germany | Personio | Data |
| Quantitative Researcher - 2027 Graduates | Graviton Research Capital | Netherlands | Greenhouse | no |
| Quantitative Researcher PhD - 2027 Internship | Graviton Research Capital | Netherlands | Greenhouse | no |
| Werkstudent IT Admin | Gusti Leder | Germany | Recruitee | no |
| Internship in Stretchable Electronics & Optics for Artificial Skin Demonstrators - 4 to 6 months | Institut Mines-Télécom | France | Recruitee | no |
| Master's Thesis Internship (5 months) Does AI-generated music make us move as much? | Institut Mines-Télécom | France | Recruitee | AI |
| Offre de stage - "Les impacts de l'IA agentique sur le travail et les organisations" - 5 mois | Institut Mines-Télécom | France | Recruitee | AI |
| Offre de Stage: « Développement d’un système embarqué « wearable » pour le retour sensoriel » - de 4 à 6 mois | Institut Mines-Télécom | France | Recruitee | no |
| Werkstudent 1st & 2nd Level IT Support | IONOS | Germany | Greenhouse | no |
| Stagiair IT E-learning | Kader Group | Netherlands | Recruitee | no |
| Product Analyst Intern – Price & Transaction | Kpler | France | Lever | no |
| Werkstudent IT | Kvlgroup | Germany | Personio | no |
| Graphics Programmer Internship | Larian Studios | Spain | Lever | no |
| 2027 Systematic Quant Researcher Internship (6-Month Off-Cycle) | Man Group | UK | Greenhouse | no |
| Quant Research Intern - London - 2027 | Marshall Wace | UK | Greenhouse | no |
| Stage UX/UI & Visual Design | Matchlab | Netherlands | Recruitee | Product |
| Werkstudent IT-Support & Administration | MeinDentist | Germany | Personio | no |
| Stage Support IT - Cybersécurité et IA | Meteoria | France | Recruitee | AI |
| Stage logiciel: Mise en conformité Cyber Resilience Act | MILLIADES | France | Recruitee | no |
| Stage - Développeur(euse) full-stack et Innovation IA | Mismo | France | Recruitee | AI |
| Werkstudent AI-adoptie & Verandermanagement | Moore MKW | Netherlands | Recruitee | AI |
| Graduate Software Developer (2027) (Newcastle) | Neptune North | UK | Greenhouse | Software |
| WERKSTUDENT*IN CRM OPERATIONS – DATA & AUTOMATION | OMR | Germany | Personio | no |
| Traineeship Cybersecurity | ON2IT | Netherlands | Recruitee | no |
| QA & Test Automation Internship | Openclaims | Netherlands | Recruitee | Software |
| Werkstudent (QA & Test Automation) | Openclaims | Netherlands | Recruitee | Software |
| Software Engineer, AI Systems (early career) | Parallel | France | Ashby | no |
| Tech Ops Intern (Web3) | Pioneer | UK | Lever | no |
| Internship - Hardware Engineer (Placement Year 2027) | PQShield | UK | Greenhouse | no |
| Internship - Software Engineer (Placement Year 2027) | PQShield | UK | Greenhouse | Software |
| Forward Deployed Intern | Project A Services (A11) | Germany | Greenhouse | Solutions |
| Stage IT Service Desk | Qbuzz | Netherlands | Recruitee | no |
| Intern - Machine Learning 12 months | Quantum-Systems | Germany | Recruitee | AI |
| Master Thesis Student – Unsupervised Detection and Tracking of RF Emissions for Airborne Spectrum Monitoring | Quantum-Systems | Germany | Recruitee | no |
| Working Student / Intern - Product Management, Air Domain | Quantum-Systems | Germany | Recruitee | Product |
| Working Student Electronics Engineering | Quantum-Systems | Germany | Recruitee | no |
| Working Student Product Management | Quantum-Systems | Germany | Recruitee | Product |
| Werkstudent/in Wirtschaftsinformatik – Remote | Roman Mayer GmbH Frankfurt | Germany | Recruitee | no |
| Product Intern | Securitize | Spain | Greenhouse | no |
| Werkstudent:in KI-Entwicklung und Automatisierung | Sinus | Germany | Personio | AI |
| Trainee im Bereich No-Code/Low-Code Automatisierung - Vollzeit | SMAI Solutions | Germany | Recruitee | no |
| Pflichtpraktikum Produktmanagement ab Februar ’27 | the nu company | Germany | Personio | Product |
| Werkstudent:in Produktmanagement ab Februar ’27 | the nu company | Germany | Personio | Product |
| AI Engineer Intern | TRUSTEQ | Germany | Personio | AI |
| Cloud & Software Engineering Working Student | TRUSTEQ | Germany | Personio | Software |
| Cybersecurity & AI Intern / Working Student | TRUSTEQ | Germany | Personio | AI |
| Masterarbeit AI - Agent Harness Frameworks | TRUSTEQ | Germany | Personio | no |
| Masterarbeit AI - Closing the Frontier Gap | TRUSTEQ | Germany | Personio | no |
| Masterarbeit AI - Evaluierung von ML-Verfahren | TRUSTEQ | Germany | Personio | no |
| Masterarbeit AI - Governance by Design für KI-Systeme | TRUSTEQ | Germany | Personio | no |
| Masterarbeit AI - Organisatorischer Wandel durch KI-Agenten | TRUSTEQ | Germany | Personio | no |
| Working Student – Data Engineering & MLOps | TYTAN Technologies | Germany | Recruitee | AI |
| Product Design Internship Jan/Feb 2027 | UNS | Netherlands | Recruitee | Product |
| STAGE en informatique | École navale | France | Teamtailor | no |
| STAGE: Recherche en informatique / Sciences des données | École navale | France | Teamtailor | Data |

### Company in our list, on another board (6)

| Title | Company | Country | Board | Core tech |
| --- | --- | --- | --- | --- |
| Data Scientist Intern - Paris | Artefact | France | Greenhouse `artefactjobs` | Data |
| Intern Data Analyst - Paris | Artefact | France | Greenhouse `artefactjobs` | Data |
| R&D Intern - Fairness in Deep Learning - Paris | Artefact | France | Greenhouse `artefactjobs` | AI |
| Stage Data Consultant - Paris | Artefact | France | Greenhouse `artefactjobs` | Data |
| Stage Software Engineer - Paris | Artefact | France | Greenhouse `artefactjobs` | Software |
| Stage Data Analyst - F / H | Epsor | France | Teamtailor `epsor` | Data |

### Everything else (19)

| Title | Company | Country | Why we miss it |
| --- | --- | --- | --- |
| [STAGE] Chargé de communication Product/UX | ADEO | France | board not found by name |
| [STAGE] Développeur fullstack | ADEO | France | board not found by name |
| Analyste IA générative et agentique - Stage | AI Builders | France | board not found by name |
| Becario/a de Automatización de Procesos e Inteligencia Artificial | Applus+ Renewable Energy Unit | Spain | board not found by name |
| Stage Développeur FULLSTACK | Crédit Agricole Nord Midi-Pyrénées | France | board not found by name |
| STAGE IA - Cas d'usage, prompts et preuves de concept | Crédit Agricole Toulouse 31 | France | board not found by name |
| Stage – Chef de projet Cybersécurité | Ekium | France | board not found by name |
| Research and Development (R&D) Graduate programme – Data Sciences & AI – UK | AstraZeneca | UK | Workday, a system we can't read |
| Internship - Generative AI Product Testing | ING | Netherlands | Workday, a system we can't read |
| Internship Model Validation, Agentic AI & Data Science Research | ING | Netherlands | Workday, a system we can't read |
| Internship: AI adoption consultant | ING | Netherlands | Workday, a system we can't read |
| AI Engineering Intern | Clera | Germany | already closed |
| Stage électronique puissance: Contrôle convertisseur DC/DC isolé | MILLIADES | France | already closed |
| Stage électronique puissance: Mise en œuvre des composants GAN | MILLIADES | France | already closed |
| Stage électronique: Espion Ethernet POE | MILLIADES | France | already closed |
| Stage électronique: USB-C Power Delivery | MILLIADES | France | already closed |
| Trainee Data Engineering* | Haeger Consulting | Germany | company not in our list, and our reader doesn't know the town (Bonn) |
| Working Student 1st & 2nd Level IT Support | IONOS | Germany | the same job on a second board |
| Product Manager Intern - Socialpoint | Zynga | Spain | the same job on a second board |

## The 382 roles on SmartRecruiters

All for the same reason: SmartRecruiters' robots.txt keeps our bot out.

| Title | Company | Country | Field (theirs) |
| --- | --- | --- | --- |
| STAGE PFE 2027 - Consultant Cybersécurité - GRC - Lille | ADVENS | France | security and IT |
| Masterarbeit: Wissen statt Cloud? Unternehmenswissen und Routing für lokale Sprachmodelle in KI-Coding-Agenten | ALTEN | Germany | security and IT |
| Stage Développeur - Outils Projets | ALTEN | France | software |
| Stage Innovation: Ingénieur Computer Vision / Deep Learning | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Data Analyst / Data Visualisation | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Data Science | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Développement Web | ALTEN | France | software |
| Stage Innovation: Ingénieur Génie logiciel / Biométrie cryptologie | ALTEN | France | software |
| Stage Innovation: Ingénieur Génie logiciel / Blockchain cryptologie | ALTEN | France | software |
| Stage Innovation: Ingénieur Génie logiciel / Développement Backend | ALTEN | France | software |
| Stage Innovation: Ingénieur Génie logiciel / Fullstack | ALTEN | France | software |
| Stage Innovation: Ingénieur Génie Logiciel / Fullstack | ALTEN | France | software |
| Stage Innovation: Ingénieur Génie Logiciel / Fullstack | ALTEN | France | software |
| Stage Innovation: Ingénieur Génie Logiciel / Intelligence Artificielle (domaine spatial) | ALTEN | France | software |
| Stage Innovation: Ingénieur Génie logiciel Frontend / Blockchain | ALTEN | France | software |
| Stage Innovation: Ingénieur Intelligence Artificielle | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Intelligence Artificielle / Computer Vision | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Intelligence Artificielle / NLP | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Intelligence Artificielle / Simulation | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Intelligence Artificielle / Système | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Intelligence Artificielle Générative | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Intelligence Artificielle Générative | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Intelligence Artificielle Générative / Système de transport intelligent | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Jumeau numérique / Validation / IA / NLP | ALTEN | France | data and AI |
| Stage Innovation: Ingénieur Robotique / Intelligence Artificielle | ALTEN | France | hardware |
| Stage Innovation: Ingénieur Robotique / Intelligence Artificielle | ALTEN | France | hardware |
| Stage Innovation: Ingénieur Réseaux 5G | ALTEN | France | security and IT |
| V.I.E C++ Simulation Developer | ALTEN | Germany | software |
| V.I.E Engineer Robotics | ALTEN | Germany | hardware |
| V.I.E Java Backend Engineer | ALTEN | Germany | software |
| V.I.E Mechatronics AIT Technician | ALTEN | Germany | hardware |
| V.I.E Software Engineer - Aeronautics | ALTEN | Germany | software |
| V.I.E. Mechatronics AIT | ALTEN | Germany | hardware |
| Stagiaire Consultant/e IA & Copilot - Nantes | ALTEREA | France | data and AI |
| Werkstudent im Produktmanagement | Anton Paar | Germany | product and design |
| Working student in product management | Anton Paar | Germany | product and design |
| Développeur Web - Stage | ASI | France | software |
| Déploiement et industrialisation d’agents IA en bureau d’études - Stage | ASSYSTEM | France | data and AI |
| Ingénieur virtualisation de systèmes Informatique Industrielle – Stage | ASSYSTEM | France | software |
| Technicien Automatisme et Informatique Industrielle - Stage | ASSYSTEM | France | software |
| Werkstudent IT-Produktmanagement mit Schwerpunkt Wissensmanagement | ATLAS | Germany | software |
| Ingénieur Intégration Logiciel UWB Radar – Stage | AUMOVIO | France | hardware |
| Ingénieur(e) Informatique - Stage | AUMOVIO | France | software |
| Pflichtpraktikum - .NET Entwicklung - ADAS Testsysteme | AUMOVIO | Germany | software |
| Pflichtpraktikum - Embedded Linux Entwicklung - ADAS Testsysteme | AUMOVIO | Germany | hardware |
| Pflichtpraktikum - IT Service, Hardware Lifecycle & IT-Projekte | AUMOVIO | Germany | hardware |
| Pflichtpraktikum - Projekt- & Produktmanagement | AUMOVIO | Germany | product and design |
| Praktikum - IT / Mitarbeit an Plattformen des Innovations- und Ideenmanagements | AUMOVIO | Germany | software |
| Praktikum - Softwareentwicklung mit .NET (Web, Mobile, Client) | AUMOVIO | Germany | software |
| Stage -Conception et Validation d’une solution de fusion radar et Smartphone UWB pour système d’accès automobile | AUMOVIO | France | hardware |
| Stagiaire en Électronique de Puissance — Analyse de Pannes & Guide de Diagnostic | AUMOVIO | France | hardware |
| Système de Contrôle Visuel Assisté pour carte électronique - Stage | AUMOVIO | France | hardware |
| UI/UX Designer - Stage | AUMOVIO | France | product and design |
| Working Student - Service Desk Agent | Avaloq | Germany | security and IT |
| Werkstudent*in Automatisierung (Schwerpunkt RPA / UiPath) | BarmeniaGothaer | Germany | software |
| Werkstudent*in Datenmanagement & Systeme Kapitalanlagen | BarmeniaGothaer | Germany | data and AI |
| Werkstudent*in im IT-Projekt - Identity & Access Management | BarmeniaGothaer | Germany | software |
| Werkstudent*in Testautomatisierung | BarmeniaGothaer | Germany | software |
| Werkstudent Data Analytics & AI | Bertelsmann | Germany | data and AI |
| Werkstudent Prozessoptimierung mit KI | Bertelsmann | Germany | data and AI |
| Stage - Développement d'Outils Data & Indicateurs HSE | BOCCARD | France | data and AI |
| Stage ingénieur développement outil IA | BOCCARD | France | data and AI |
| Stagiaire en Développement d’un agent IA | BOCCARD | France | data and AI |
| Stagiaire informatique - capteur intelligents IO-Link | BOCCARD | France | software |
| Stagiaire Ingénieur Informatique IA / Développement | BOCCARD | France | software |
| Abschlussarbeit Datengetriebene Modellierung zur Regelung von Wärmepumpen – Kombination physikalischer Kältekreismodelle mit künstlicher Intelligenz | Bosch | Germany | data and AI |
| Abschlussarbeit: KI-Agent für automatisierte Maschinendiagnose und Ursachenanalyse | Bosch | Germany | data and AI |
| Internship in GenAI Knowledge Assistant for Engineering | Bosch | Germany | data and AI |
| Internship IoT, Software & GenAI | Bosch | Germany | hardware |
| Internship Product Management Chassis | Bosch | Germany | product and design |
| Junior Managers Program (Trainee) - Start your Leadership Journey in R&D Semiconductors | Bosch | Germany | hardware |
| Junior Managers Program (Trainee) - Starte deine Leadership Journey im Bereich R&D Semiconductors | Bosch | Germany | hardware |
| Mandatory Internship AI Agent for Automated Machine Diagnostics and Root-Cause Analysis | Bosch | Germany | data and AI |
| Mandatory Internship UX/UI Design and Prototyping for Connected Products - Bosch eBike Systems | Bosch | Germany | product and design |
| Master Thesis AI-Based Prediction of Nonlinear Coupled Dynamic Systems | Bosch | Germany | data and AI |
| Masterarbeit Deep Learning auf multivariaten Zeitreihendaten im Motorradbereich | Bosch | Germany | data and AI |
| Masterarbeit Experimentelle Untersuchung und Optimierung der akustischen Eigenschaften eines Luftkühlsystems für Elektronik | Bosch | Germany | hardware |
| Masterarbeit Kopplung der FEM und der Peridynamik zur Korrosionssimulation in Python | Bosch | Germany | software |
| Masterarbeit: KI-gestützte Vorhersage nichtlinearer gekoppelter dynamischer Systeme | Bosch | Germany | data and AI |
| Pflichtpraktikum im Bereich Agile Softwareentwicklung, Automatisierung & KI | Bosch | Germany | product and design |
| Pflichtpraktikum im Bereich Full-Stack Developer | Bosch | Germany | software |
| Pflichtpraktikum im Bereich Prozessmanagement & AI Transformation | Bosch | Germany | data and AI |
| Pflichtpraktikum KI & Digital Transformation im Projektmanagement | Bosch | Germany | data and AI |
| Pflichtpraktikum Künstliche Intelligenz bei Bosch eBike Systems | Bosch | Germany | data and AI |
| Pflichtpraktikum Künstliche Intelligenz im Projektmanagement – Produktentwicklung Injektoren Direkteinspritzung Benzin & Wasserstoff | Bosch | Germany | data and AI |
| Pflichtpraktikum Produktmanagement und Digitalstrategie | Bosch | Germany | product and design |
| Pflichtpraktikum UX/UI-Design und Prototyping für vernetzte Produkte – Bosch eBike Systems | Bosch | Germany | product and design |
| Pflichtpraktikum: KI-Agent für automatisierte Maschinendiagnose und Ursachenanalyse | Bosch | Germany | data and AI |
| Praktikum - Datenerfassung | Bosch | Germany | data and AI |
| Praktikum - IT-Projektmanagement im Automobilbereich | Bosch | Germany | software |
| Praktikum als GenAI-Wissensassistent*in im Engineering | Bosch | Germany | data and AI |
| Praktikum Data Analysis & Software-Engineering UX | Bosch | Germany | data and AI |
| Praktikum Full Stack Entwicklung für Laserprototyp mit C#, XAML & Python | Bosch | Germany | software |
| Praktikum Human-AI Experience | Bosch | Germany | data and AI |
| Praktikum im Bereich Enterprise Data & AI im Sondermaschinenbau | Bosch | Germany | data and AI |
| Praktikum im Bereich industrielle Bildverarbeitung, Datenanalyse und KI | Bosch | Germany | data and AI |
| Praktikum im Bereich IoT, Software & GenAI | Bosch | Germany | hardware |
| Praktikum im Bereich Prozess- und Datenanalyse (Industrie 4.0) | Bosch | Germany | data and AI |
| Praktikum im Bereich Software Engineering | Bosch | Germany | software |
| Praktikum im Bereich Sondermaschinenbau, Mechatronik, Konstruktion | Bosch | Germany | hardware |
| Praktikum im Bereich UI/UX - Design | Bosch | Germany | product and design |
| Praktikum im Bereich User Experience - UX-Design oder User Research | Bosch | Germany | product and design |
| Praktikum im internationalen Produktmanagement | Bosch | Germany | product and design |
| Praktikum im Produktmanagement | Bosch | Germany | product and design |
| Praktikum im Produktmanagement Fahrwerk | Bosch | Germany | product and design |
| Praktikum in Data Analytics und Automation | Bosch | Germany | data and AI |
| Praktikum in der fertigungsnahen Softwareintegration, Bildverarbeitung und Prozessbetreuung | Bosch | Germany | software |
| Praktikum in KI-Schulungen, Prompting und AI Tools mit UX-Fokus | Bosch | Germany | data and AI |
| Praktikum Softwareentwicklung für Bosch eBike Systems ABS | Bosch | Germany | software |
| Praktikum Softwareentwicklung im Projektmanagement-Umfeld | Bosch | Germany | software |
| Praktikum UX/UI Design – Enterprise Applications & Generative AI | Bosch | Germany | product and design |
| Thesis AI Agent for Automated Machine Diagnostics and Root-Cause Analysis | Bosch | Germany | data and AI |
| Werkstudent Agentic AI & Microsoft Copilot Studio | Bosch | Germany | data and AI |
| Werkstudent im Bereich Agentic AI, AI Security und Developer Automation | Bosch | Germany | data and AI |
| Werkstudent im Fertigungsbereich Backend - Management Assistant | Bosch | Germany | software |
| Werkstudent im Fertigungsbereich Backend für Automatisierung und Augmented Reality | Bosch | Germany | software |
| Werkstudent im Testlabor – Hardware & Automation | Bosch | Germany | hardware |
| Werkstudent Internationales Produktmanagement | Bosch | Germany | product and design |
| Werkstudent IT | Bosch | Germany | software |
| Werkstudent Produktmanagement MEMS-Sensoren | Bosch | Germany | product and design |
| Werkstudent, Fachpraktikant Analog Circuit Design and Measurement | Bosch | Germany | hardware |
| Working Student - Software Quality Assurance | Brainlab | Germany | software |
| Stage Data Analyst | Cerfrance Brocéliande | France | data and AI |
| Stage Data Analyst RH & IA - Power BI / Automatisation | Cerfrance Brocéliande | France | data and AI |
| Stage Data et Power Query | Cerfrance Brocéliande | France | data and AI |
| Praktikant*in / Werkstudent*in im Bereich IT-Support - Düsseldorf | Clifford Chance | Germany | security and IT |
| Stage - Data Scientist / ML Engineer | Coface | France | data and AI |
| Stage - Ingénieur Informatique – Low-Code, Data & Support Citizen Developers | Coface | France | software |
| Stage - Software Engineer Python | Coface | France | software |
| Prompt Engineer and AI Solutions Intern | Constanter Philanthropy Services | Netherlands | data and AI |
| Graduate STEM Developer (Summer 2027) | Data Intellect | UK | software |
| Werkstudent - Data, Privacy & Platform Enforcement | De Brauw Blackstone Westbroek | Netherlands | data and AI |
| Brand Ads Data Analyst Intern Spain | Delivery Hero | Spain | data and AI |
| Intern, Product Operations (Vendor) | Delivery Hero | Germany | product and design |
| Thesis Intern Trustworthy AI | Deloitte Netherlands | Netherlands | data and AI |
| Werkstudent Diversity, Equity & Inclusion – Data Analytics focus | Deloitte Netherlands | Netherlands | data and AI |
| IT Intern | Delta Electronics | Netherlands | software |
| Working Student - Marketing & Sales Support, Robotics | Delta Electronics | Germany | hardware |
| Working Student - Robotics & Application Development | Delta Electronics | Germany | hardware |
| Stage - Consultant ServiceNow & Agents IA | Devoteam | France | data and AI |
| Stage de fin d’études – Consultant.e Hyperautomation / RPA Engineer | Devoteam | France | software |
| Stage – Développeur Web (ServiceNow) | Devoteam | France | software |
| INTERNSHIP - Cybersecurity | Drees & Sommer | Spain | security and IT |
| Werkstudent IT-Support | Drees & Sommer | Germany | software |
| Werkstudent IT-Support | Drees & Sommer | Germany | software |
| Werkstudent IT-Systemadministration (IAM) | Drees & Sommer | Germany | software |
| Internship / AI & Automation Engineer – Innovation | Egis Group | France | data and AI |
| Stage Ingénieur / Master 2 - Développement d’un agent IA pour l’automatisation de notices acoustiques | Egis Group | France | data and AI |
| Ingénieur.e Mécatronique en stage | Eurofins | France | hardware |
| MBO Stage Mechatronica | Eurofins | Netherlands | hardware |
| Stage - Ingénieur Chef de Projets en Intelligence Artificielle - Nantes (44) | Eurofins | France | data and AI |
| Stage - Ingénieur Informatique / Business Analyst - Nantes (44) | Eurofins | France | software |
| Stage - Ingénieur Microbiologie & Intelligence Artificielle - Vénissieux (69) | Eurofins | France | data and AI |
| Werkstudent Datenmanagement & internationale Projektunterstützung | Eurofins | Germany | data and AI |
| Working Student Data Management & International Project Support | Eurofins | Germany | data and AI |
| Bachelor- / Masterarbeit: Künstliche Intelligenz in der Rückführung der wertsteigernden Kreislaufwirtschaft | FIR e. V. an der RWTH Aachen | Germany | data and AI |
| Bachelor- oder Masterarbeit: Strukturiertes Projektmanagement für ERP-Projekte | FIR e. V. an der RWTH Aachen | Germany | software |
| Masterarbeit: Strategie mit KI – Status quo und Zukunftsbild | FIR e. V. an der RWTH Aachen | Germany | data and AI |
| Masters Thesis: Structured Project Management for ERP-Projects | FIR e. V. an der RWTH Aachen | Germany | software |
| Trainee Data Analyst - Elevation Programme | Frasers Group | UK | data and AI |
| Werkstudent Backend-Entwicklung – Digital Manufacturing & IIoT | Gerresheimer | Germany | software |
| Werkstudent IT | Heimstaden | Germany | software |
| Werkstudent IT, Digitalisierung & KI | HR Dpt. | Germany | software |
| Stage - AI Engineer LLM - Paris | Iliad - Free | France | data and AI |
| Stage - Data Engineer - Paris | Iliad - Free | France | data and AI |
| Stage - Data Scientist - Paris | Iliad - Free | France | data and AI |
| Masterarbeit mit vorgeschaltetem Praktikum im Bereich DevOps / Toolentwicklung | KOSTAL Group | Germany | security and IT |
| Werkstudent Elektronik | KOSTAL Group | Germany | hardware |
| Werkstudent Hardware-Entwicklung | KOSTAL Group | Germany | hardware |
| Stagiair(e) Reporting P&C - Data Science & Pay Equity Analytics | KPMG Nederland | Netherlands | data and AI |
| ICT stagiair(e) bij KPN Onsite Servicedesk in Diemen | KPN | Netherlands | security and IT |
| Stage FE - Consultant Analytics | Labelium | France | data and AI |
| Internship: Develop an End-to-End Test Automation Framework for the Lely Astronaut | Lely | Netherlands | software |
| Meewerkstage: Robotica & Digital Twins – Bouw mee aan de toekomst van autonome landbouw | Lely | Netherlands | hardware |
| Data Analyst Internship - 6 Months | Lesaffre | France | data and AI |
| Assistant Product Owner, stage de fin d'études [Luxe-Retail] | Magellan | France | product and design |
| Stagiaire de fin d'étude Consultant ERP Transformation - Janvier 2027 | MAZARS | France | software |
| Stage PFE - Java/Angular | Meritis | France | software |
| AI & Automation Intern | MET Group | Spain | data and AI |
| Stagiaire IA et Automatisation du Pilotage Produit | MONEXT | France | data and AI |
| Pflichtpraktikum Fullstack Engineer | montamo | Germany | software |
| Business Data (Film IT) Intern | NBCUniversal | UK | data and AI |
| Product Management UX Intern (Hayu) | NBCUniversal | UK | product and design |
| Internship - Android Software Engineer | Netatmo | France | software |
| Internship – iOS Developer | Netatmo | France | software |
| Stage - Développement embarqué: Passerelle multiprotocole Zigbee/Thread | Netatmo | France | hardware |
| Technical Product Owner | Netatmo | France | product and design |
| Werkstudent KI & Digitalisierung in der Verfahrenstechnik | NETZSCH Group | Germany | data and AI |
| Software Engineer (Intern) | Nexthink | Spain | software |
| Stage - Développeur·euse·x - Java & Compilation Native/N | OCTO Technology | France | software |
| Werkstudent IT Workplace Services | OTTO FUCHS KG | Germany | software |
| 2027 Summer Internship - Digital (Digital Trust & Cyber Security) - London | PA Consulting | UK | security and IT |
| Studentische Aushilfe Software Asset Management | R+V Allgemeine Versicherung | Germany | software |
| Data Management Trainee | Radisson Hotel Group | Spain | data and AI |
| Digital Product Development Trainee | Radisson Hotel Group | Spain | product and design |
| IT Support Trainee | Radisson Hotel Group | Spain | security and IT |
| Graduate C# Developer | Radius | UK | software |
| Werkstudent Digital Design | Redcare Pharmacy | Germany | hardware |
| Stage - Data Scientist | REXEL | France | data and AI |
| AI Campus Network: Goethe-Universität x Roland Berger | Roland Berger | Germany | data and AI |
| Consulting Intern AI & Data | Roland Berger | Germany | data and AI |
| GenAI Consulting Intern | Roland Berger | Germany | data and AI |
| Graduate IT - UK | Rotork | UK | software |
| Stage PFE - Ingénieur IT - Optimisation IA | RTE | France | data and AI |
| Stage - Ingénieur Cybersécurité | Rydge | France | security and IT |
| Global Product Supply Finance & Data Analytics Intern | Santen | Netherlands | data and AI |
| PhD Internship - AI Research – Tabular Foundation Models and Neuro-Symbolic AI | SAP | Germany | data and AI |
| SAP Werkstudent – SAP BTP Development & AI Engineering | SAP | Germany | data and AI |
| SAP Working Student – SAP BTP Development & AI Engineering | SAP | Germany | data and AI |
| Werk oder Abschlussstudent: Platform Engineer AI Foundation | SAP | Germany | security and IT |
| Werkstudent – Analytics & Insight Consulting (Data & AI) | SAP | Germany | data and AI |
| Werkstudent – Software Developer / Customer Industry Solutions (CIS) | SAP | Germany | software |
| Working and Thesis Student: Platform Engineer - AI Foundation | SAP | Germany | security and IT |
| Working Student - Distributed Energy Resources - Energy Data Management | SAP | Germany | data and AI |
| Working Student - Project Management: Sovereign Cloud Alliances | SAP | Germany | security and IT |
| Working Student - SAP HANA Cloud Infrastructure | SAP | Germany | security and IT |
| Working Student - User Experience (UX) Design at SAP Customer Experience (PD&XM) | SAP | Germany | product and design |
| Working Student Consulting Data & AI | SAP | Germany | data and AI |
| Working Student – ABAP Kernel Core Development & AI Enablement | SAP | Germany | software |
| Working Student – AI Insights (PX Engineering) | SAP | Germany | data and AI |
| Working Student – IT Process Documentation, Enablement & AI Innovation | SAP | Germany | software |
| Working Student – Platform User Experience Research | SAP | Germany | product and design |
| Working Student – Software Developer / Customer Industry Solutions (CIS) | SAP | Germany | software |
| Working Student – Software Development in Sports Technology | SAP | Germany | software |
| Internship Product Management | Scalable | Germany | product and design |
| Internship Product Management | Scalable | Germany | product and design |
| Internship Quantitative Trading (Market Making) | Scalable | Germany | quant |
| Working Student IT Solutions Management | Scalable | Germany | software |
| Working Student Product Management | Scalable | Germany | product and design |
| Final year Internship - CIO, Data & AI Advisory | Sia | France | data and AI |
| Final Year Internship - Consultant - CIO, Data & AI Advisory | Sia | France | data and AI |
| Final year internship - Data Scientist & AI Consultant | Sia | France | data and AI |
| Final year internship - DevOps / Platform Engineer | Sia | France | security and IT |
| Final year internship - Marketing Data Scientist | Sia | France | data and AI |
| Stage de fin d'études - Cybersecurity & AI Trust | Sia | France | security and IT |
| Stage de fin d'études - Cybersecurity Software Engineer | Sia | France | security and IT |
| VIE Data Science & AI - Amsterdam | Sia | Netherlands | data and AI |
| Praktikum als Applied AI Engineer | SIXT | Germany | data and AI |
| Werkstudent:in – Field Force Support & CRM-Datenqualität (Veeva) | Sobi | Germany | data and AI |
| [STAGE] - DATA Engineer | SOCOTEC | France | data and AI |
| [STAGE] AI Engineer | SOCOTEC | France | data and AI |
| [STAGE] Data Scientist | SOCOTEC | France | data and AI |
| Part Time AI Internship | SOCOTEC UK & Ireland | UK | data and AI |
| Stage - Chef de Produit Digital Junior | SOMFY Group | France | product and design |
| Stage - Développeur Logiciel Embarqué | SOMFY Group | France | software |
| Graduate Program Cloud Computing | Sopra Steria | Germany | security and IT |
| Stage - Analyste Threat Intelligence - Sciences Politiques - Cybersécurité - Toulouse | Sopra Steria | France | security and IT |
| Stage - Business Analyst - Agile - Transport - Île-de-France | Sopra Steria | France | product and design |
| Stage - Chef/fe de projet - Cybersécurité - Toulouse | Sopra Steria | France | security and IT |
| Stage - Concepteur(trice) / Développeur(se) GMAO Carl - Business Line Solutions & Expertises - Toulouse | Sopra Steria | France | software |
| Stage - Concepteur(trice) / Développeur(se) GMAO Maximo - Business Line Solutions et Expertises - Toulouse | Sopra Steria | France | software |
| Stage - Consultant Digital Product Passport - Colomiers | Sopra Steria | France | product and design |
| Stage - Consultant(e) Stratégie - Cybersécurité - Île-De-France | Sopra Steria | France | security and IT |
| Stage - Consultant/e Power Platform, IA et Data - Business Line Développement Régional - Lyon | Sopra Steria | France | data and AI |
| Stage - Data & Staffing Operations / Resource Management - Cybersécurité - Toulouse | Sopra Steria | France | data and AI |
| Stage - Data Engineer - Services Financiers - Nantes | Sopra Steria | France | data and AI |
| Stage - Data Engineer - Services Publics - Nantes | Sopra Steria | France | data and AI |
| Stage - Développement de Solutions IA - Centre de Modernisation du SI - Nantes | Sopra Steria | France | data and AI |
| Stage - Développement d’un agent IA pour génération de modèles métiers - Défense & Sécurité - Aix-en-Provence | Sopra Steria | France | data and AI |
| Stage - Développeur / se C++/QT - IA - Implémentation d'un chatbot dans le produit BOREADES - Défense & Sécurité - Toulon | Sopra Steria | France | software |
| Stage - Développeur Fullstack – Défense & Sécurité – Île-de-France | Sopra Steria | France | software |
| Stage - Développeur(se) Full Stack & IA agentique - Air Traffic Management - Toulouse | Sopra Steria | France | software |
| Stage - Développeur(se) Full Stack Java - Aeroline - Toulouse | Sopra Steria | France | software |
| Stage - Développeur(se) JAVA - Transport - Nantes | Sopra Steria | France | software |
| Stage - Développeur(se) Java / Cobol - Services Financiers - Ile de France | Sopra Steria | France | software |
| Stage - Développeur(se) Java / Cobol - Services Financiers - Rodez | Sopra Steria | France | software |
| Stage - Développeur(se) Java Fullstack – Services Financiers – Le Mans | Sopra Steria | France | software |
| Stage - Développeur(se) Java R&D pour un Centre de Mission - Spatial - Toulouse | Sopra Steria | France | software |
| Stage - Développeur(se) Java/Angular - Services Publics - Toulouse | Sopra Steria | France | software |
| Stage - Développeur(se) portail Web full stack Java / Angular - Energie & Telecom – Toulouse | Sopra Steria | France | software |
| Stage - Développeur/ se C++ Qt - Mise en place de fonctionnalités dans le produit BOREADES - Défense & Sécurité - Toulon | Sopra Steria | France | software |
| Stage - Développeur/euse Java - Aix-en-Provence | Sopra Steria | France | software |
| Stage - Développeur/euse Java augmenté/e par l'IA - Business Line Développement Régional - Annecy | Sopra Steria | France | software |
| Stage - Développeur/se - Java - Business Line Développement Régional - Clermont-Ferrand | Sopra Steria | France | software |
| Stage - Développeur/se .NET - BL Région - Aix-en-Provence | Sopra Steria | France | software |
| Stage - Développeur/se d'applications de simulation C++/Qt - Défense & Sécurité - Toulon | Sopra Steria | France | software |
| Stage - Développeur/se Fullstack - Telecom, Medias & Entertainment - Orléans | Sopra Steria | France | software |
| Stage - Développeur/se Fullstack Java/Angular - Aéroline - Toulon | Sopra Steria | France | software |
| Stage - Développeur/se Java - Biot | Sopra Steria | France | software |
| Stage - Développeur/se Java - BL Région - Montpellier | Sopra Steria | France | software |
| Stage - Equipier(e) Agile dans un contexte multi-applications - Energie & Télécom - Rennes | Sopra Steria | France | product and design |
| Stage - IA / Contract Management - Défense et Sécurité - Le Plessis Robinson/Rungis | Sopra Steria | France | data and AI |
| Stage - IA/Maitrise Technique Système - Défense et Sécurité - Le Plessis Robinson / Rungis | Sopra Steria | France | data and AI |
| Stage - Ingénieur /e Développement C# / React - Refonte des outils OVI/OEM2 - Défense & Sécurité - Toulouse | Sopra Steria | France | software |
| Stage - Ingénieur Full Stack - Services Financiers - Brest | Sopra Steria | France | software |
| Stage - Ingénieur Full Stack - Services Financiers - Nantes | Sopra Steria | France | software |
| Stage - Ingénieur(e) Cybersécurité Industrielle - Aix-en-Provence | Sopra Steria | France | security and IT |
| Stage - Ingénieur(e) d'étude développeur - Liaison de données tactiques - Logiciel de conception de Réseau L16 - Défense & Sécurité - Aix en Provence | Sopra Steria | France | software |
| Stage - Ingénieur(e) d'étude développeur - Liaison de données tactiques - Logiciel d’extraction de trames LDT - Défense & Sécurité - Aix en Provence | Sopra Steria | France | software |
| Stage - Ingénieur(e) d'étude développeur - Liaison de données tactiques - Passerelle d'interconnexion de simulateurs - Défense & Sécurité - Aix en Provence | Sopra Steria | France | software |
| Stage - Ingénieur(e) Data - Aéroline - Aix-en-Provence | Sopra Steria | France | data and AI |
| Stage - Ingénieur(e) de Développement - Java - Défense & Sécurité - Rennes | Sopra Steria | France | software |
| Stage - Ingénieur(e) DevOps - Toulon | Sopra Steria | France | security and IT |
| Stage - Ingénieur(e) Développement d’Applications pour la Surveillance de l’Espace - Spatial - Toulouse | Sopra Steria | France | software |
| Stage - Ingénieur(e) en Développement d’Agents IA pour la Création Industrialisée d’IHM - Spatial - Toulouse | Sopra Steria | France | data and AI |
| Stage - Ingénieur(e) IA Industrielle - Aeroline - Toulouse | Sopra Steria | France | data and AI |
| Stage - Ingénieur(e) études et développement Big Data - Transport - Nantes | Sopra Steria | France | data and AI |
| Stage - Ingénieur(e) études et développement Java / Angular - Services Publics - Nantes | Sopra Steria | France | software |
| Stage - Ingénieur/e Cybersécurité - Le Plessis-Robinson / Rungis | Sopra Steria | France | security and IT |
| Stage - IVQ - IA - Défense & Sécurité - Le Plessis Robinson | Sopra Steria | France | data and AI |
| Stage - UX, développement React et déploiement de Crimson PICS, solution numérique de gestion de crise - Défense & Sécurité - Toulouse | Sopra Steria | France | product and design |
| Stage Développeur.se C# - Services Financiers - Strasbourg | Sopra Steria | France | software |
| Stage Développeur/se - Java - Energie & Telecom - Ile-de-France | Sopra Steria | France | software |
| Stage IA/DevOps Étude et mise en place d’un environnement d’intégration - Défense & Sécurité - Le Plessis-Robinson/Rungis | Sopra Steria | France | data and AI |
| Stage Ingénieur/e IA – Reinforcement Learning - Défense & Sécurité - Aix-en-Provence | Sopra Steria | France | data and AI |
| Stage – Développeur(se) Java / Cobol - Services Financiers - Nantes | Sopra Steria | France | software |
| Stage – Étude et mise en place d'une solution de système de fichiers partagé pour un cluster Kubernetes - Spatial - Toulouse | Sopra Steria | France | security and IT |
| Stage: Consultant/e Cybersécurité GRC - Défense & Sécurité - Le Plessis Robinson | Sopra Steria | France | security and IT |
| Werkstudent GenAI & Agentic AI | Sopra Steria | Germany | data and AI |
| Werkstudent KI-Engineering im Public Sector | Sopra Steria | Germany | data and AI |
| Développeur Full-Stack Java / Angular - Stage de fin d'études | SQLI | France | software |
| Développeur Java GMAO - Stage de fin d'études | SQLI | France | software |
| Développeur Mobile - Stage de fin d'études | SQLI | France | software |
| Développeur Web Fullstack Angular / React / Node.js - Stage de fin d'études | SQLI | France | software |
| Ingénieur DevOps - Stage de fin d'études | SQLI | France | security and IT |
| Stage de pré-embauche – Développeur Fullstack Java/Angular | SQLI | France | software |
| Internship as Quantitative Analyst in Intraday Trading | Statkraft | Germany | quant |
| Chargé de projet BI - stage | Stäubli | France | data and AI |
| Data Analyst – Amélioration Continue - stage | Stäubli | France | data and AI |
| Internship - Pipeline Data Science | Syngenta Group | Netherlands | data and AI |
| Stage de 6 mois en Bio-informatique appliquée aux pangénomes et à l’analyse de phénotypes | Syngenta Group | France | software |
| Abschlussarbeit (Bachelor/Master) im Bereich Produktmanagement | SYNTEGON | Germany | product and design |
| Ingénieur DevOps | Talan | France | security and IT |
| Stage Data Engineer | Talan | France | data and AI |
| Stagiaire AI Engineer – LLM et systèmes intelligents | Talan | France | data and AI |
| Alternance – Evaluation de l’IA en management de projet | TechnicAtome | France | data and AI |
| Graduate Consultant - Cyber / AI - 2027 | TTP | UK | security and IT |
| Graduate Consultant - Electronic Engineering - 2027 | TTP | UK | hardware |
| Summer Internship - Cyber / AI Consultant - 2027 | TTP | UK | security and IT |
| Year In Industry Placement - Electronic Engineering Consultant - 2027 | TTP | UK | hardware |
| UI Designer Assistant – Stage 6 mois – The Crew Motorfest | Ubisoft | France | product and design |
| Alternant - Data Analyst | UFF | France | data and AI |
| ASPIRE Global Service Centre – Service Desk Level 1/Level 2 Analyst | Version 1 | UK | security and IT |
| Solution Engineer (Intern) | VusionGroup | Spain | software |
| Accompagner les Tech Leaders à l'ère de l'IA - Stage de fin d'études | Wavestone | France | data and AI |
| AI & Agentic Engineer - Stage de fin d'études | Wavestone | France | data and AI |
| AI & Cybersecurity Consultant - Stage de fin d'études | Wavestone | France | data and AI |
| AI Analytics & Data Visualization - Stage de fin d'études | Wavestone | France | data and AI |
| AI Analytics & Data Visualization – Jeune diplômé·e | Wavestone | France | data and AI |
| AI for Software, Cloud & Operations - Stage de fin d'études | Wavestone | France | data and AI |
| Analyste IA générative et agentique - Stage | Wavestone | France | data and AI |
| Business Analytics, Data Visualization & BI - Stage de fin d'étude | Wavestone | France | data and AI |
| Cloud & IA - Consultant·e Junior en Transformation Digitale - CTO Advisory – stage de fin d'études | Wavestone | France | security and IT |
| Cloud: Comment adapter les systèmes d'information aux enjeux de résilience et de souveraineté ? (Stage de fin d'études) | Wavestone | France | security and IT |
| Comment créer de la valeur avec l'IA au sein du SI ? (Stage de fin d'études) | Wavestone | France | data and AI |
| Comment faire du Cloud un levier de transformation du système d'information ? (Stage de fin d'études) | Wavestone | France | security and IT |
| Comment moderniser les infrastructures cloud face aux défis technologiques et organisationnels ? (Stage de fin d'études) | Wavestone | France | security and IT |
| Consultant.e AI & Technology Transformation - Stage de fin d'études | Wavestone | France | data and AI |
| Consultant.e.s - Stage de fin d'études - Nantes – CIO/CYB – Comment structurer une gouvernance IA responsable et inclusive ? AI Act, biais, accessibilité, adaptation culturelle | Wavestone | France | data and AI |
| Consultant.e.s - Stage de fin d'études – Nantes – IA – Digital Workplace: Comment profiter de l'intégration de Power Automate dans Copilot Studio? | Wavestone | France | data and AI |
| Consultant.e.s en Cybersécurité – Nantes - Stage de fin d'études | Wavestone | France | security and IT |
| Consultant.e.s en transformation IA / Data – Nantes - Stage de fin d'études | Wavestone | France | data and AI |
| Consultant·e AI et Data Platform – Jeune diplômé·e | Wavestone | France | data and AI |
| Consultant·e Artificial Intelligence for Business Transformation – Jeune diplômé·e - Nantes | Wavestone | France | data and AI |
| Consultant·e Data et AI Engineer – Jeune diplômé·e - Nantes | Wavestone | France | data and AI |
| CTO, CIO & IA - Consultant·e Junior en Transformation Digitale – CTO/CIO Advisory - stage de fin d'études | Wavestone | France | data and AI |
| Data Gouvernance & Data Management - Stage de fin d'étude | Wavestone | France | data and AI |
| Data Platform, Analytics Engineering & Data for IA | Wavestone | France | data and AI |
| Expérimentation des solutions IA orientées développement applicatif - Stage de fin d'étude | Wavestone | France | data and AI |
| IA & Digital Workplace - Consultant·e Junior en Transformation Digitale - CTO Advisory – stage de fin d'études | Wavestone | France | data and AI |
| IA & SI – Consultant·e Junior - CTO Advisory - stage de fin d'études | Wavestone | France | data and AI |
| Stage - Comment l’IA peut-elle piloter et accélérer la transformation de la résilience des organisations ? | Wavestone | France | data and AI |
| Stage - Consultant·e Cybersécurité & Confiance Numérique | Wavestone | France | security and IT |
| Stage de fin d'études - Consultant.e Cloud, Infrastructures, Réseaux & Workplace - Marseille | Wavestone | France | security and IT |
| Stage de fin d'études - Consultant.e Cybersécurité - Lyon | Wavestone | France | security and IT |
| Stage de fin d'études - Consultant.e Data/IA - Marseille | Wavestone | France | data and AI |
| Stage de fin d'études - Consultant·e Agentic & GenAI Engineer | Wavestone | France | data and AI |
| Stage de fin d'études - Consultant·e AI et Data Platform | Wavestone | France | data and AI |
| Stage de fin d'études - Consultant·e Artificial Intelligence for Business Transformation | Wavestone | France | data and AI |
| Stage de fin d'études - Consultant·e Data et AI Engineer | Wavestone | France | data and AI |
| Stage de fin d'études - Consultant·e Machine Learning & AI Engineer | Wavestone | France | data and AI |
| Stage de fin d'études - Sujet de stage: Data, IA & IoT: la performance des entreprises par la donnée | Wavestone | France | data and AI |
| Stage de fin d'études / Conseil en Transformation, IA & Technologies / Nantes | Wavestone | France | data and AI |
| Stage de fin d’études — Conception, déploiement et opérations des systèmes d’IA | Wavestone | France | data and AI |
| Stage de fin d’études — Data Platform: construire, comprendre et gouverner la plateforme data & IA moderne | Wavestone | France | data and AI |
| Stage de fin d’études — LLM-as-a-Judge: évaluation automatique, fiabilité et qualité des modèles d’IA | Wavestone | France | data and AI |
| Stage de fin d’études — Machine Unlearning: vers des modèles d’IA capables d’oublier | Wavestone | France | data and AI |
| Stage de fin d’études — Piloter l’IA: gouvernance et modèle opérationnel pour l’IA et la Data | Wavestone | France | data and AI |
| Stage de fin d’études — Plateformes agentiques & IA: concevoir et piloter les plateformes de demain | Wavestone | France | data and AI |
| Stage de fin d’études — Process Mining & Innovation Technologique: outillage et IA appliquée | Wavestone | France | data and AI |
| Évolution des infrastructures réseau: quels enjeux pour les organisations ? (Stage de fin d'études) | Wavestone | France | security and IT |
| Stage Ingénieur IA & Automatisation | École M | France | data and AI |
