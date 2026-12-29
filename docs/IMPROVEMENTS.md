# Improvements, 29 December 2026

A standard polish pass on a closed project: fix what did not work, make the existing screens clearer, and simplify the code behind them. No new modules, and no page or API address changed. A second round on the same day dealt with the limits the first round left open, refreshed the data and added a welcome tour.

## Summary

- **Trend figures are now real.** The dashboard showed changes such as PowerPoint +1567%. They came from mismatched skill spellings, a growing dataset and a hand-written table of percentages.
- **The fit analyser gives a sound answer with or without AI.** The old fallback scored Python, SQL, Excel and Power BI 5 out of 100, and gave "R, Go" 65.
- **Pages load ready to read.** The dashboard made 10 API calls on every load; it now makes none until a filter is used.
- **AI runs on free models.** Six free OpenRouter models take turns and cover for each other, so no credits are needed.
- **The data is up to date.** 1,531 postings were added on 29 December 2026, for 11,354 in total.
- **New visitors get a tour.** It opens on the first visit and can be replayed at any time.
- **There is a [72-second video](https://youtu.be/aouvRyBRgqE)** that explains the app with one worked example.
- **Job links work.** Graduan ignored the search term in our links, so every link opened the same full list.

| Check | Before | After |
|---|---|---|
| Lint | pass | pass |
| Build | pass | pass |
| Type check (new script) | - | pass |
| Tests (new) | none | 32 pass |
| Browser checks (local, not in the repo) | - | 26 pass |
| `console.log` calls, mostly in scripts | 58 | 45 |

## Function inventory

"Before" was checked on the live site and in the original code, "after" on a local production build at 1440 and 390 px.

| Function | Before | After | Evidence |
|---|---|---|---|
| Skills demand chart | Split counts for skills with several spellings | Works | Test on the real dataset |
| Industry, city and level filters | Worked, but lost on refresh; a slow old reply could replace a newer one | Works, kept in the URL | Browser checks for refresh, reset, bad value and slow reply |
| Filter with no matches or a failed request | - | Clear message with a reset or retry button | Browser checks |
| Trending skills | Wrong, up to +1567% | Works, largest is +72% | Test that no real trend is absurd |
| Trend lines | Wrong, up to +50,700% | Works, drawn from saved snapshots | Same test |
| Salary by skill | Skewed by yearly and mistyped pay | Works | Unit test |
| Skills by industry heatmap | Blank cells for skills outside an industry's top 20 | Works, every cell filled | Test that rows add up |
| Fit analyser | AI call failed; fallback scores were wrong | Works from posting data | Unit and browser checks, including nonsense input, offline and retry |
| AI summary in the analyser | Failed: the OpenRouter account has no credits | Works on free models, up to 50 requests a day; the data-based summary shows otherwise | Seen working in the browser; rotation and daily limit covered by unit tests |
| Welcome tour | - | Works at both sizes | Automated walk through all 5 chapters and 17 steps |
| Career paths | Digital marketing counted as Technology; many finance titles missed | Works | Unit tests, browser check |
| Search on Graduan links | Opened an unfiltered list | Works, search box is filled in | Browser check on graduan.com |
| API with bad input | 500 on invalid JSON; unknown filters returned 200 | 400 with a clear message | API tests |
| Unknown page | Default page | Page in the app's style with a way back | Browser check |
| Data scripts: Wobb, JSearch and snapshot | - | Work | Full run on 29 December 2026 |
| Data script: skill reading | Needed credits | Works on free models; stops cleanly at the daily limit and carries on next time | 4,563 postings now have AI-read skills |
| Data script: JobStreet | - | **Blocked by the site** (HTTP 403), so it is out of the routine run | Script stops with a clear message |

## What changed

**Data** (`lib/pipeline`, `lib/labels.ts`, `lib/types`)
- Trends compare each skill's share of all skills mentioned over the newest 31 snapshots, and screens name the start date, so growth of the dataset no longer looks like demand. Skills with too few postings show no percentage.
- Repeated postings are removed, skill spellings merged, and impossible salaries left out.
- Industry comes from the job title first, then from the listed skills. Internships always count as junior.
- Example job titles count each employer once, so reposts do not dominate.
- Hospitality, marketing, creative and business were added as industries. Postings with no clear industry fell from 7,268 to 2,099.
- The dataset is loaded and cached in one place. Before, each API call read 11 MB of JSON again.

**Fit analyser and AI** (`lib/analyzer/fit.ts`, `lib/claude`)
- The score, gaps, roles and salaries come from the 40 postings closest to the person's skills. AI only writes the summary and learning tips, so it cannot invent figures.
- The result from the data shows at once, and the AI summary replaces the standard one when it arrives.
- A model that fails rests for a minute while the next one is tried. After a rejected key or a used-up daily allowance, AI calls pause for 10 minutes.
- When AI reads skills from a posting, it may only use skill names employers already use, and it has to quote the words that show each skill. A quote that is not in the posting is dropped. Without this, 80 postings at a time came back with guesses such as "Customer Service, Sales" for a data scientist.

**API** (`lib/api`, `app/api`)
- All routes share one handler for errors, parameters and cache headers. Addresses are unchanged.

**Interface** (`app`, `components`, `store`)
- Pages are rendered at build time. The data date is shown.
- One card, heading, error and trend style across the app. Buttons use the brand indigo.
- The app has its own logo, favicon, phone icons and link preview image. See `brand/BRAND.md`.
- Phone layouts, keyboard use, focus rings, reduced motion and screen reader labels were improved.
- Small samples are labelled on career paths.
- The heatmap uses the full width, with the trend lines below it.
- The welcome tour is in `components/onboarding` and `public/onboarding`. It is remembered per browser.

**Scripts and housekeeping**
- The five data scripts share one helper file, write files safely and stop after repeated failures.
- A personal email address was removed from the scrapers' request headers, and teammates' contact details from `CONTEXT.md`.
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

- **Daily AI limit.** An OpenRouter account without credits gets 50 free-model requests a day, shared by the live site and the skill reading script.
- **Postings without skills.** AI has now read every posting. 537 of 11,354 name no skill it could find, so skill counts leave them out.
- **"Other" industry.** 2,099 postings do not clearly name an industry.
- **The data is a snapshot.** Scheduled collection was switched off before this pass and was left off. Nothing was collected between 6 October and 29 December 2026.
- **JobStreet** blocks the scraper. No attempt was made to get around that.
- Older planning documents describe the original build. `CONTEXT.md` has a short list of what replaced it.
