# Improvements, 29 December 2026

A standard polish pass on a closed project: fix what did not work, make the existing screens clearer, and simplify the code behind them. No new modules, and no page or API address changed.

## Summary

- **Trend figures are now real.** The dashboard showed changes such as PowerPoint +1567%. They came from mismatched skill spellings, a growing dataset and a hand-written table of percentages.
- **The fit analyser gives a sound answer with or without AI.** The old fallback scored Python, SQL, Excel and Power BI 5 out of 100, and gave "R, Go" 65.
- **Pages load ready to read.** The dashboard made 10 API calls on every load; it now makes none until a filter is used.
- **Job links work.** Graduan ignored the search term in our links, so every link opened the same full list.

| Check | Before | After |
|---|---|---|
| Lint | pass | pass |
| Build | pass | pass |
| Type check (new script) | - | pass |
| Tests (new) | none | 28 pass |
| Browser checks (local, not in the repo) | - | 26 pass |
| `console.log` calls, mostly in scripts | 58 | 45 |

## Function inventory

"Before" was checked on the live site and in the original code, "after" on a local production build at 1440 and 390 px.

| Function | Before | After | Evidence |
|---|---|---|---|
| Skills demand chart | Split counts for skills with several spellings | Works | Test on the real dataset |
| Industry, city and level filters | Worked, but lost on refresh; a slow old reply could replace a newer one | Works, kept in the URL | Browser checks for refresh, reset, bad value and slow reply |
| Filter with no matches or a failed request | - | Clear message with a reset or retry button | Browser checks |
| Trending skills | Wrong, up to +1567% | Works, largest is +73% | Test that no real trend is absurd |
| 30-day trend lines | Wrong, up to +50,700% | Works, drawn from saved snapshots | Same test |
| Salary by skill | Skewed by yearly and mistyped pay | Works | Unit test |
| Skills by industry heatmap | Blank cells for skills outside an industry's top 20 | Works, every cell filled | Test that rows add up |
| Fit analyser | AI call failed; fallback scores were wrong | Works from posting data | Unit and browser checks, including nonsense input, offline and retry |
| AI summary in the analyser | Failed: the OpenRouter account has no credits | **Still off** until credits are added; the data-based summary shows instead | API replies 402; merge logic tested with sample replies only |
| Career paths | Digital marketing counted as Technology; many finance titles missed | Works | Unit tests, browser check |
| Search on Graduan links | Opened an unfiltered list | Works, search box is filled in | Browser check on graduan.com |
| API with bad input | 500 on invalid JSON; unknown filters returned 200 | 400 with a clear message | API tests |
| Unknown page | Default page | Page in the app's style with a way back | Browser check |
| Data scripts: Wobb and snapshot | - | Work | Run in a separate copy, 3 postings added |
| Data scripts: JSearch and skill extraction | - | Stop with a clear message without a valid key; full run not tested | Run in a separate copy |
| Data script: JobStreet | - | **Blocked by the site** (HTTP 403) | Run in a separate copy |

## What changed

**Data** (`lib/pipeline`, `lib/labels.ts`, `lib/types`)
- Trends compare each skill's share of all skills mentioned over 30 days, so growth of the dataset no longer looks like demand. Skills with too few postings show no percentage.
- Repeated postings are removed, skill spellings merged, and impossible salaries left out.
- Industry comes from the job title first, then from the listed skills. Internships always count as junior.
- Example job titles count each employer once, so reposts do not dominate.
- The dataset is loaded and cached in one place. Before, each API call read 11 MB of JSON again.

**Fit analyser and AI** (`lib/analyzer/fit.ts`, `lib/claude`)
- The score, gaps, roles and salaries come from the 40 postings closest to the person's skills. AI only writes the summary and learning tips, so it cannot invent figures.
- After a rejected key or empty balance, AI calls pause for 10 minutes. The first analysis took about 4 seconds in testing and later ones under 1 second.

**API** (`lib/api`, `app/api`)
- All routes share one handler for errors, parameters and cache headers. Addresses are unchanged.

**Interface** (`app`, `components`, `store`)
- Pages are rendered at build time. The data date is shown, because collection stopped on 6 October 2026.
- One card, heading, error and trend style across the app. Buttons use the brand indigo.
- Phone layouts, keyboard use, focus rings, reduced motion and screen reader labels were improved.
- Small samples are labelled on career paths.

**Scripts and housekeeping**
- The five data scripts share one helper file, write files safely and stop after repeated failures.
- A personal email address was removed from the scrapers' request headers.
- The unused Anthropic SDK and five template images were removed. `tsx` is now a listed dependency.

## Before and after

| | Before | After |
|---|---|---|
| Dashboard | ![Dashboard before](images/polish-2026-12/dashboard-1440-before.webp) | ![Dashboard after](images/polish-2026-12/dashboard-1440-after.webp) |
| Career paths | ![Career paths before](images/polish-2026-12/career-1440-before.webp) | ![Career paths after](images/polish-2026-12/career-1440-after.webp) |
| Dashboard on a phone | ![Phone before](images/polish-2026-12/dashboard-390-before.webp) | ![Phone after](images/polish-2026-12/dashboard-390-after.webp) |

Fit analyser result, after:

![Fit analyser result](images/polish-2026-12/analyser-after.webp)

## Not done and known issues

- **OpenRouter credits.** The AI summary needs a top-up. It has not been tested against the live model since the rewrite.
- **Postings without skills.** 3,711 of 9,823 postings list no skills, so skill counts leave them out. Running `npm run extract` with credits would fill them in.
- **"Other" is the largest industry.** 7,268 postings do not clearly name one of the seven industries.
- **The data is a snapshot.** Scheduled collection was switched off before this pass and was left off.
- **JobStreet** blocks the scraper. No attempt was made to get around that.
- `lib/data/industry-map.json` is not used by the code. It stays because older documents refer to it.
- Older planning documents describe the original build. `CONTEXT.md` has a short list of what replaced it.
