# Early-career jobs we read but don't show (24 December 2026)

**Result:** of 100 open, tech-looking jobs that the site leaves out, 15 should have been shown, 79 are rightly left out and 6 are unclear. Of the 15, 7 count as core tech (software, data, AI, product, or forward deployed and solutions engineering).

**Why they are missed:** all 15 for the same reason. The rules in `lib/extract/local.ts` decide the level from the title and the board's own labels. They open the description only for "associate" and sales development titles. These 15 have a plain title such as "Product Manager", and the line that opens them to juniors ("1–2 years of experience") is in the description.

## How the 100 were picked

1,776 open jobs in our five countries had a tech-looking title and weren't shown. They fall into three groups:

| Group | Jobs | Read | Should be shown | Unclear |
| --- | ---: | ---: | ---: | ---: |
| **Early words:** plain title, and the description has words such as "junior", "graduate" or "1–2 years" | 50 | 50, all of them | 14 | 4 |
| **Other:** plain title, none of those words | 724 | 40, at random | 1 | 2 |
| **Senior title:** senior, lead, head, staff and similar | 1,002 | 10, at random | 0 | 0 |

- The first group was read in full, so its 14 (7 of them core tech) are a count, not an estimate.
- The second group had 1 in 40. That could mean a handful or several dozen among its 724, so don't quote a total from it.
- "Tech-looking" is a wide word match. It also catches titles such as "Business Developer".

## How each one was judged

By the "Level" part of `evals/labelling-guide.md`: junior is about 0–2 years of experience, and a job open to several levels counts as the most junior one. A job that asks for at least 2 years is marked unclear. "No years or level found" counts as rightly left out.

One agent (Claude) judged them, from the title and the lines about experience, not the whole description. Nobody has checked its answers.

## The 100 jobs

"Core tech" is filled in only for jobs that should have been shown.

| Title | Company | Group | Should be shown? | Core tech | What the listing says |
| --- | --- | --- | --- | --- | --- |
| Customer Solutions Consultant - French Market | Agicap | early words | yes | Solutions | asks for 1–3 years; the rules don't read that |
| Customer Solutions Consultant - Spanish Market | Agicap | early words | yes | Solutions | asks for 1–2 years; the rules don't read that |
| Security Software Engineer (x/f/m) - Tech Foundations | Alan | early words | yes | Software | open to every level, juniors included; the rules don't read that |
| 🌐 Security & Legal Specialist - Customer Care | Alan | early words | yes | no | asks for at least 1–2 years; the rules don't read that |
| Technical Onboarding Engineer (x/f/m) - Phone Assistant | Doctolib | other | yes | no | asks for first work experience; the rules don't read that |
| HQ -  AI Business Analyst (German-speaking) | Jobandtalent | early words | yes | AI | asks for 0–3 years; the rules don't read that |
| HQ - Finance Systems Analyst (Remote) | Jobandtalent | early words | yes | no | asks for 1–3 years; the rules don't read that |
| Forward Deployed Software Engineer - Spain | Palantir | early words | yes | Solutions | asks for 1+ years; the rules don't read that |
| Forward Deployed Software Engineer - UK Government | Palantir | early words | yes | Solutions | asks for 1+ years; the rules don't read that |
| Fraud Analyst - German Market 🇩🇪 | Qonto | early words | yes | no | asks for 1–2 years; the rules don't read that |
| KYCB Analyst (Portuguese market) 🇵🇹 | Qonto | early words | yes | no | asks for 1–2 years; the rules don't read that |
| Product Manager – Autonomous Robots (m/f/d) | RobCo | early words | yes | Product | fresh graduates welcome, 1–4 years; the rules don't read that |
| Mechanical Engineer (m/f/d) | Sereact | early words | yes | no | asks for 1+ year; the rules don't read that |
| Project Engineer - Robotic Cells | Sereact | early words | yes | no | asks for 1+ year; the rules don't read that |
| Robotics Project Manager (m/f/d) | Sereact | early words | yes | no | asks for 1–3 years, internships count; the rules don't read that |
| Data Engineer | Alan | early words | unclear |  | welcomes early-career people but asks for 4+ years |
| Data Engineer | Alan | early words | unclear |  | welcomes early-career people but asks for 4+ years |
| iOS Engineer (all genders) | Avelios Medical | other | unclear |  | no years given; reads like it could suit a student |
| Backend/API Engineer, Money as a Service (Product) | Stripe | early words | unclear |  | asks for 2 to 12+ years |
| Software Engineer, Money Movement | Stripe | early words | unclear |  | asks for 2 to 12+ years |
| AIT MGSE Engineer - Lunar Lander | The Exploration Company | other | unclear |  | asks for at least 2 years |
| Data Engineer | Adyen | early words | no |  | 3+ years |
| Supply Chain Data Engineer & Integration Manager | Adyen | early words | no |  | 4+ years |
| Fullstack Software Engineer (x/f/m) - Mo Medical | Alan | other | no |  | 3+ years |
| Pre-Sales / Sales Engineer | Alan | other | no |  | 6+ years |
| Product Designer | Alan | early words | no |  | 5+ years |
| Applied AI Engineer, Enterprise | Anthropic | other | no |  | 6+ years |
| Manager, Forward Deployed Engineering | Anthropic | early words | no |  | 10+ years |
| Manager, Forward Deployed Engineering | Anthropic | early words | no |  | 10+ years |
| Research Engineer, Pretraining | Anthropic | other | no |  | proven track record |
| Senior / Staff Electrical Test Engineer (m/f/d), E/E Development | ARX Robotics | senior title | no |  | senior level in the title |
| Lead Solution Consultant - Chemicals & Energy | Celonis | senior title | no |  | senior level in the title |
| Technical Program Manager - Data & Context Model | Celonis | early words | no |  | 8+ years |
| Network Deployment Engineer | Cloudflare | early words | no |  | 8+ years |
| Technical Program Manager, AI Delivery for Public Sector & Defence, UK | Cohere | other | no |  | 6+ years |
| Forward Deployed Engineer - Emerging Enterprise & DNB | Databricks | other | no |  | extensive experience |
| Manager, Field Engineering France  - Specialist Solutions Architects | Databricks | early words | no |  | manages a team |
| Senior Staff Software Engineer - Delta | Databricks | senior title | no |  | senior level in the title |
| Manager I, Engineering - Husky | Datadog | early words | no |  | manages a team |
| Manager I, Engineering - Language Platform | Datadog | other | no |  | manages a team |
| Senior Manager, Systems & Technology - Global Safety & Security | Datadog | senior title | no |  | senior level in the title |
| AI-Native Creative Producer | Deblock | early words | no |  | no years or level found |
| Software Engineer II (Full-Stack) - Growth | Deliveroo | other | no |  | level II, track record asked |
| Product Designer | Dexory | other | no |  | 3+ years |
| Business Developer - Orléans (x/f/m) | Doctolib | other | no |  | no years or level found |
| Software Engineer II - Kibana Platform Security | Elastic | other | no |  | 3+ years |
| Software Engineering Manager - Global UX - Applications - Platform | Elastic | other | no |  | manages a team |
| Android Engineer - Creative App | ElevenLabs | other | no |  | track record asked |
| Full-Stack Engineer | ElevenLabs | other | no |  | no years or level found |
| Senior Principal Engineer | Fin | senior title | no |  | senior level in the title |
| Engineering Manager, GitLab Ecosystem | GitLab | other | no |  | manages a team |
| Data Protection Officer (12 month FTC) | GoCardless | early words | no |  | 8+ years |
| Data Protection Officer (12 month FTC) | GoCardless | early words | no |  | 8+ years |
| Partner Solution Engineer III | GoCardless | senior title | no |  | senior level in the title |
| IT Support Engineer (m,f,x) | HelloFresh | other | no |  | no years or level found |
| IT Engineer | Helsing | other | no |  | no years or level found |
| Product Manager – Perception & Sensor Fusion - Air | Helsing | other | no |  | no years or level found |
| Site Reliability Engineer | Helsing | other | no |  | no years or level found |
| Systems Security Architect - Combat Aircraft | Helsing | senior title | no |  | senior level in the title |
| Turbopump Turbine Engineer (m/f/d) | Isar Aerospace | other | no |  | 4+ years |
| Senior Full Stack Engineer with German (f/m/x) - Government Solutions | LiveEO | senior title | no |  | senior level in the title |
| GRC Analyst | Mews | early words | no |  | about 3 years |
| Platform Builder | Mews | early words | no |  | no years or level found |
| AI Scientist | Mistral AI | early words | no |  | no years or level found |
| AI Scientist, RSI | Mistral AI | early words | no |  | no years or level found |
| AI Scientist, Safety | Mistral AI | early words | no |  | no years or level found |
| Applied AI Engineer, CyberSecurity, Defense | Mistral AI | early words | no |  | 5+ years |
| Research Engineer - Cybersecurity (RL Environments) | Mistral AI | early words | no |  | no years or level found |
| Research Engineer - Eval Platform | Mistral AI | early words | no |  | 4+ years |
| Research Engineer,  Robotics | Mistral AI | early words | no |  | no years or level found |
| Research Engineer, Latency & Throughput | Mistral AI | early words | no |  | no years or level found |
| Research Engineer, Machine Learning | Mistral AI | early words | no |  | 4+ years |
| Research Engineer, Reinforcement Learning Systems | Mistral AI | early words | no |  | no years or level found |
| Research Engineer, Sandboxes | Mistral AI | early words | no |  | no years or level found |
| Research Software Engineer | Mistral AI | early words | no |  | 4+ years |
| Software Engineer (Golang), Sandbox | Mistral AI | other | no |  | 5+ years |
| Enterprise Account Executive, AI Natives | MongoDB | other | no |  | 8+ years |
| Applied AI Engineering Manager, Startups / Core | OpenAI | early words | no |  | manages a team |
| Applied AI Engineering Manager, Startups / Greenfield | OpenAI | early words | no |  | manages a team |
| Forward Deployed Engineer (FDE), Life Sciences - London | OpenAI | other | no |  | 6+ years |
| Software Engineer, Integrity Foundations - London | OpenAI | other | no |  | 5+ years |
| Finance Strategy & Ops Analyst (f/h) | Pennylane | other | no |  | significant experience |
| Solution Consultant - London | Pigment | other | no |  | earlier pre-sales experience |
| RevOps Performance Analyst | Pleo | other | no |  | no years or level found |
| Senior Engineering Manager (Data Platform) | Preply | senior title | no |  | senior level in the title |
| Mechanical Design Engineer | Proxima Fusion | other | no |  | no years or level found |
| Scientist, Model Validation and Experimental Data Analysis | Proxima Fusion | other | no |  | research experience in the field |
| Business Developer Germany - Account Growth Germany 🇩🇪 (m/w/d) | Qonto | other | no |  | no years or level found |
| Business Developer Partnerships Financial Ecosystem (m/w/d) | Qonto | other | no |  | no years or level found |
| Product Owner Internal Automation | Qualifyze | other | no |  | several years |
| Automation, IT Systems & Security Specialist (m/f/d) | RobCo | other | no |  | several years |
| Engineering Manager – Control & Low-Level Software (m/f/d) | RobCo | early words | no |  | 3+ years leading teams |
| Engineering Manager Cloud (Infra) | Skello | early words | no |  | 7 to 10 years |
| Intermediate Fullstack Developer | Skello | early words | no |  | 3 to 4 years |
| Cyber Security Staff Engineer - Application Security | Solaris | senior title | no |  | senior level in the title |
| Test Bench Engineer | The Exploration Company | other | no |  | 5+ years |
| Data Platform Engineer | Trade Republic | other | no |  | 3+ years |
| Applied Scientist/Machine Learning Engineer, Gaia | Wayve | early words | no |  | 4+ years |
| Sensor Calibration Engineering Manager | Wayve | other | no |  | manages a team |
| Forward Deployed Engineer (Client-Facing) / LATAM, Remote (US time zones) | Workwize | other | no |  | about 4 years |
