# SignalMap — Malaysia Talent Demand Intelligence

> **Talentbank Tech Hackathon 2026 · Team Dang Wangi**
> Live demo: **[signal-map-silk.vercel.app](https://signal-map-silk.vercel.app)**

SignalMap is an AI-powered talent intelligence platform that tells Malaysian graduates and employers what skills the job market actually demands, using 9,823 real job postings collected between June and October 2026.

---

## What it does

| Module | Description | Status |
|---|---|---|
| **Talent Market Intelligence** | Skill demand chart, industry heatmap, salary bands, 30-day trends | ✅ Live |
| **Career Path Navigator** | Industry-by-industry progression ladders (Junior → Lead) | ✅ Live |
| **Skill Gap Analysis** | Compare your skills with the 40 postings most like your profile | ✅ Live |
| **Learning Path Recommender** | Missing skills ranked by how often those postings ask for them, with a rough learning time | ✅ Live |
| **Employer Intelligence** | Filter demand by industry, city, seniority | ✅ Live |

---

## Example use cases

### 1. "What skills are in demand in Malaysia?"
Go to [/dashboard](https://signal-map-silk.vercel.app/dashboard). The Skills demand chart ranks the top 20 skills by number of postings, and bar colour shows whether each is rising, stable or falling. Trending skills lists the biggest 30-day gains.

### 2. "I'm a fresh grad. What's my market fit?"
Select **Analyse my fit** and enter your skills (for example Python, SQL, Excel, Power BI). You get:
- A fit score from 0 to 100, measured against the 40 postings closest to your profile
- Which of your skills those postings ask for
- What to learn next, with how many of those postings list it
- The closest roles, with salary ranges from real postings
- A link to search each role on Graduan by Talentbank

Every number comes from the posting data. When an OpenRouter key with credits is available, AI writes the summary and learning tips; without one, the analyser still gives the full result.

### 3. "What does a tech career ladder look like in Malaysia?"
Go to [/career-path](https://signal-map-silk.vercel.app/career-path) and select **Technology**. Each level from junior to lead shows typical titles, top skills and average monthly pay, plus how many postings it is based on.

### 4. "I'm hiring in finance. What does the market ask for?"
On the dashboard, set **Industry** to Finance. The chart and salaries update, and the link in the address bar can be shared with the filter included.

---

## Data pipeline

```
JSearch API (RapidAPI)          ─┐
Wobb.my (Hiredly) scraper       ─┼─► scraped-jobs.json
JobStreet scraper               ─┘
         +
Seed jobs (50 curated)          ─── seed-jobs.json
         │
         ▼
AI skill extraction for postings without skills (GPT-4o-mini via OpenRouter)
         │
         ▼
lib/data/history/YYYY-MM-DD.json  ← trend snapshots
         │
         ▼
lib/pipeline  ← remove duplicates, merge skill spellings, classify industry, compute trends
         │
         ├─► pages, rendered at build time
         └─► /api/data/*  /api/analyze
```

**Current dataset:** 9,823 postings · 4,580 skills · 114 daily snapshots (15 June to 6 October 2026). 6,112 of the postings list skills. The daily refresh is switched off; it can be started by hand from GitHub Actions.

**Sources:**
- [Wobb.my](https://wobb.my): 9,675 postings from Malaysian startups and SMEs, skills included
- [JSearch via RapidAPI](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch): 98 postings from a LinkedIn, Indeed and Glassdoor aggregator
- 50 curated seed postings
- JobStreet: a scraper is included, but the site blocks it (HTTP 403), so it adds no postings

---

## Running locally

```bash
git clone https://github.com/Azimlearning/SignalMap
cd SignalMap
npm install
```

Create `.env.local`:
```
OPENROUTER_API_KEY=<your key from openrouter.ai>
JSEARCH_API_KEY=<your key from rapidapi.com/jsearch>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

The app runs without any keys. They are only needed for the AI summary and for collecting new data.

```bash
npm run dev          # start dev server at localhost:3000
npm test             # unit, API and real-dataset checks
npm run typecheck    # TypeScript
npm run lint         # ESLint
npm run fetch        # fetch live jobs from JSearch API
npm run scrape       # scrape Wobb.my + JobStreet
npm run extract      # AI skill extraction on new jobs
npm run snapshot     # save today's trend snapshot
npm run pipeline     # fetch, scrape, extract and snapshot in sequence
```

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2 · App Router · TypeScript strict |
| Styling | Tailwind CSS v4 (CSS custom properties) |
| UI | shadcn/ui v4 (`@base-ui/react`) |
| Charts | Recharts ^3.8 |
| State | Zustand ^5 |
| AI | OpenRouter → GPT-4o-mini (extraction) + GPT-4o (analysis) |
| Data | JSearch API + Wobb.my scraper + seed dataset |
| Deploy | Vercel (auto-deploy on push to `main`) |
| CI/CD | GitHub Actions, data pipeline started by hand |

---

## Team

**Team Dang Wangi** · Talentbank Tech Hackathon 2026  
Contact: fakhrulazim.am@gmail.com
