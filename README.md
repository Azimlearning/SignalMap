<div align="center">

<img src="docs/readme/logo.svg" width="120" alt="SignalMap logo: a map pin holding a small rising chart">

# SignalMap

**Signal, not noise.**<br>
See which skills Malaysian employers ask for, what they pay, and how your own skills compare, worked out from 11,354 real job postings.

<p>
  <a href="https://signal-map-silk.vercel.app"><img src="https://img.shields.io/badge/Live_demo-signal--map--silk.vercel.app-3730a3?style=for-the-badge&logo=vercel&logoColor=white" alt="Live demo: signal-map-silk.vercel.app"></a>
  <a href="https://youtu.be/aouvRyBRgqE"><img src="https://img.shields.io/badge/Video-72_seconds-ff0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Video: 72 seconds"></a>
  <img src="https://img.shields.io/badge/Talentbank-Tech_Hackathon_2026-0f766e?style=for-the-badge" alt="Talentbank Tech Hackathon 2026">
  <img src="https://img.shields.io/badge/Tests-32_passing-2ea44f?style=for-the-badge" alt="Tests: 32 passing">
</p>

<sub>built with</sub>

<p>
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=flat&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React_19-20232a?style=flat&logo=react&logoColor=61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/shadcn%2Fui-000000?style=flat&logo=shadcnui&logoColor=white" alt="shadcn/ui">
</p>

<p>
  <img src="https://img.shields.io/badge/OpenRouter_free_models-6467f2?style=flat&logo=openrouter&logoColor=white" alt="OpenRouter free models">
  <img src="https://img.shields.io/badge/NVIDIA_Nemotron-76b900?style=flat&logo=nvidia&logoColor=white" alt="NVIDIA Nemotron">
  <img src="https://img.shields.io/badge/Google_Gemma_4-4285f4?style=flat&logo=google&logoColor=white" alt="Google Gemma 4">
  <img src="https://img.shields.io/badge/GitHub_Actions-2088ff?style=flat&logo=githubactions&logoColor=white" alt="GitHub Actions">
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white" alt="Vercel">
</p>

<sub>Talentbank Tech Hackathon 2026 · Team Dang Wangi, Universiti Teknologi PETRONAS</sub>

</div>

---

Graduates choose what to learn from advice and guesswork, while the answer sits in thousands of job postings nobody has time to read. SignalMap reads them and shows the skills, salaries and career steps behind them. One rule holds throughout: every number comes from the postings. AI reads the skills in postings that list none, quoting the words that show them, and writes the summary. It never sets a score or a salary.

**Try it: [signal-map-silk.vercel.app](https://signal-map-silk.vercel.app)**. It is the real app, not a recording. There is nothing to sign up for, and a short tour shows you around.

<p align="center">
  <a href="https://youtu.be/aouvRyBRgqE"><img src="docs/readme/explainer.gif" width="640" alt="Clip from the SignalMap video: a graduate asks what to learn next, 11,354 job ads fill the screen, and data analysis comes out as the gap"></a><br>
  <sub><a href="https://youtu.be/aouvRyBRgqE">▶ Watch the 72-second video on YouTube</a></sub>
</p>

<p align="center">
  <img src="docs/readme/dashboard.jpg" width="820" alt="SignalMap dashboard: the top 20 skills by number of job postings, with filters for industry, city and seniority">
</p>

## Run it locally

You need Node.js 20.9 or newer. The app runs without any keys; you only lose the AI-written summary.

```bash
git clone https://github.com/Azimlearning/SignalMap && cd SignalMap
npm install
cp .env.example .env.local   # optional keys, explained in the file
npm run dev
```

Open <http://localhost:3000>.

| Key | What it is for |
|---|---|
| `OPENROUTER_API_KEY` | The AI summary, and reading skills from new postings. Free models only, so no credits are needed. |
| `JSEARCH_API_KEY` | Collecting new postings from JSearch. |
| `NEXT_PUBLIC_APP_URL` | The address the app runs at. |

## What it does

| | |
|---|---|
| **Skills demand** | The 20 skills most postings ask for, coloured by whether demand is rising, stable or falling. Filter by industry, city and seniority, and share the filtered link. |
| **Trends and pay** | The skills gaining the most ground, and the average monthly salary range for each top skill. |
| **Skills by industry** | A heatmap of the top skills across 11 named industries and "other". |
| **Personal fit analyser** | Enter your skills and get a score out of 100 against the 40 postings closest to your profile, what to learn next, and matching roles with pay. Each role links to a job search on Graduan by Talentbank. |
| **Career paths** | For each industry, typical titles, skills and pay from junior to lead, with the number of postings behind each level. |
| **Guided tour** | A five-chapter tour of the main features. Replay it any time from the Tour button. |

## Architecture

<p align="center">
  <img src="docs/readme/architecture.png" width="820" alt="Architecture: scripts collect postings into JSON files, the pipeline cleans them, and pages and API routes read the result. The fit analyser also asks free OpenRouter models for a summary.">
</p>

<details>
<summary>Diagram source (Mermaid)</summary>

```text
flowchart TB
    subgraph collect["scripts/ · run by hand"]
        extract["extract<br/>read missing skills"]
        fetch["fetch and scrape<br/>JSearch, Wobb.my"]
        snap["snapshot<br/>daily skill counts"]
    end
    data[("lib/data<br/>postings and snapshots, JSON")]
    subgraph app["Next.js on Vercel"]
        pipe["lib/pipeline<br/>clean, classify, find trends"]
        fit["lib/analyzer<br/>fit score and gaps"]
        api["app/api<br/>filters and analysis"]
        pages["Pages<br/>built ahead of time"]
    end
    ai["OpenRouter free models<br/>Nemotron, Particle, Gemma"]
    extract <--> data
    fetch --> data
    snap <--> data
    extract <--> ai
    data --> pipe
    pipe --> pages
    pipe --> fit
    pipe --> api
    fit --> api
    api <-- "summary only" --> ai
```

</details>

**AI is optional by design.** The score, gaps, roles and salaries are calculated first and shown at once, then the AI summary replaces the standard one if it arrives.

**Free models take turns.** Six models share the work. If one is busy or gives an unusable answer, the next is tried and the first rests for a minute. The list is in [`lib/claude/client.ts`](lib/claude/client.ts).

## The data

Collected from 15 June to 29 December 2026.

| | |
|---|---|
| Postings | 11,354 after removing repeats |
| Sources | [Wobb.my](https://wobb.my) 11,136 · [JSearch](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch) 168 · curated by the team 50 |
| Postings with skills | 10,817 (95%), of which AI read the skills in 4,563 |
| Different skills | 4,638 after merging spellings |
| Saved snapshots for trends | 115 |

## Honest limits

- **One source dominates.** About 98% of postings come from Wobb.my, so the picture leans towards the employers who advertise there.
- **Not every posting lists skills.** 537 name none that AI could find, and are left out of the skill counts.
- **Some postings have no clear industry.** 2,099 are grouped as "other".
- **AI can misread a posting.** Many carry only a two or three sentence summary. AI has to quote the words that show each skill, and code drops any quote that is not there, but some labels are still loose.
- **The data is a snapshot.** Collection is started by hand, and nothing was collected between 6 October and 29 December 2026.
- **The fit score is a guide.** It measures overlap with similar postings and has not been tested against real hiring results. Learning times are rough estimates.
- **Free AI has a daily limit.** An OpenRouter account without credits gets 50 free-model requests a day. After that, the analyser shows its standard summary.
- **Skills you enter are sent to a free AI model** to write the summary. Leave out personal details.
- **JobStreet is not included.** It refuses automated visits, and we did not try to get around that.

## Tests

| What | Command |
|---|---|
| Unit, API and real-dataset tests (32) | `npm test` |
| Types | `npm run typecheck` |
| Lint | `npm run lint` |
| Production build | `npm run build` |

## Updating the data

| Command | What it does |
|---|---|
| `npm run fetch` | Gets new postings from JSearch |
| `npm run scrape` | Gets new postings from Wobb.my |
| `npm run extract` | Reads skills from postings that list none. It saves as it goes, so it can carry on the next day |
| `npm run snapshot` | Saves today's skill counts for the trends |
| `npm run pipeline` | Runs all four in order |

The same steps can be started from the Actions tab on GitHub.

## Deployment

Vercel builds and publishes every push to `main`. Set `OPENROUTER_API_KEY` and `NEXT_PUBLIC_APP_URL` in the Vercel project settings, then redeploy.

## Repository layout

```text
app/          pages and API routes
components/   screens, charts, tour and shared interface parts
lib/          data pipeline, fit analyser, AI client and the dataset
scripts/      collect postings, read skills, save snapshots
store/        dashboard filter state
tests/        unit, API and dataset tests
docs/         project documents and README pictures
```

## Documentation

| Doc | What's in it |
|---|---|
| [`docs/CONTEXT.md`](docs/CONTEXT.md) | The current state of the project and the decisions behind it |
| [`docs/IMPROVEMENTS.md`](docs/IMPROVEMENTS.md) | What changed after the hackathon, with before and after pictures |
| [`docs/brand/BRAND.md`](docs/brand/BRAND.md) | The logo, colours and how to use them |
| [`docs/PRD.md`](docs/PRD.md) | The original product requirements |
| [`docs/CONCEPT_BRIEF.md`](docs/CONCEPT_BRIEF.md) | The hackathon concept brief |

## Screens

<table>
  <tr>
    <td width="50%"><img src="docs/readme/home.jpg" alt="Home page with the headline See what Malaysia is hiring for"><br><sub><b>Home.</b> What the app does and how much data is behind it.</sub></td>
    <td width="50%"><img src="docs/readme/analyser.jpg" alt="Fit analyser result with a score, skills held, what to learn next and closest roles"><br><sub><b>Fit analyser.</b> A score, the gaps and the closest roles.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/heatmap.jpg" alt="Heatmap of the top skills across industries"><br><sub><b>Skills by industry.</b> Darker means more postings within that industry.</sub></td>
    <td width="50%"><img src="docs/readme/career.jpg" alt="Career paths by industry, with titles, skills and pay at each level"><br><sub><b>Career paths.</b> Titles, skills and pay at each level.</sub></td>
  </tr>
</table>

## Team Dang Wangi

<table>
  <tr>
    <td align="center" width="25%"><a href="https://github.com/Azimlearning"><img src="docs/readme/azim.jpg" width="140" alt="Fakhrul Azim"></a><br><b><a href="https://github.com/Azimlearning">Fakhrul Azim</a></b></td>
    <td align="center" width="25%"><a href="https://github.com/Aidirrr"><img src="docs/readme/khaidhir.jpg" width="140" alt="Muhammad Khaidhir bin Mohd Razin"></a><br><b><a href="https://github.com/Aidirrr">Muhammad Khaidhir bin Mohd Razin</a></b></td>
    <td align="center" width="25%"><a href="https://github.com/aliasya"><img src="docs/readme/aliasya.jpg" width="140" alt="Alia Syahira"></a><br><b><a href="https://github.com/aliasya">Alia Syahira</a></b></td>
    <td align="center" width="25%"><a href="https://github.com/farahjayy"><img src="docs/readme/farah.jpg" width="140" alt="Nur Farah Ahmad Nazri"></a><br><b><a href="https://github.com/farahjayy">Nur Farah Ahmad Nazri</a></b></td>
  </tr>
</table>

## Licence

No open-source licence has been chosen yet, so all rights are reserved: © 2026 Team Dang Wangi.
