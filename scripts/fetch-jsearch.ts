/**
 * JSearch (RapidAPI) Malaysia job fetcher
 *
 * Usage:
 *   npx tsx scripts/fetch-jsearch.ts [--limit 100] [--pages 3]
 *
 * Fetches real Malaysian job listings from JSearch — aggregates LinkedIn, Indeed, etc.
 * Requires JSEARCH_API_KEY env var. Free tier: 200 req/mo on RapidAPI.
 * Sign up: https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch
 *
 * Appends new postings to lib/data/scraped-jobs.json (dedupes by id).
 * After fetching, run:
 *   echo "y" | npx tsx scripts/extract-skills.ts   ← AI skill extraction
 *   npx tsx scripts/save-snapshot.ts               ← save trend snapshot
 */
import type { JobPosting } from '../lib/types'
import { inferSeniority, mapCity, mapIndustry } from '../lib/pipeline/normalize'
import { errorMessage, loadEnvLocal, numberArg, saveNewJobs, sleep } from './lib/shared'

loadEnvLocal()

const JSEARCH_HOST = 'jsearch.p.rapidapi.com'
const RATE_LIMIT_MS = 600

// Diverse queries to get coverage across all six tracked industries
const SEARCH_QUERIES = [
  'software developer Malaysia',
  'data analyst Malaysia',
  'finance accountant Malaysia',
  'healthcare nurse doctor Malaysia',
  'civil mechanical engineer Malaysia',
  'retail operations manager Malaysia',
  'manufacturing production Malaysia',
]

// ── JSearch API types ─────────────────────────────────────────────────────────
interface JSearchJob {
  job_id: string
  job_title?: string
  employer_name?: string
  employer_company_type?: string
  job_city?: string
  job_state?: string
  job_is_remote?: boolean
  job_description?: string
  job_min_salary?: number | null
  job_max_salary?: number | null
  job_salary_currency?: string | null
  job_salary_period?: string | null
  job_posted_at_datetime_utc?: string
}

interface JSearchResponse {
  status?: string
  data?: JSearchJob[]
  error?: Record<string, unknown>
}

// ── Mapping ───────────────────────────────────────────────────────────────────
function mapJob(raw: JSearchJob, queryHint: string): JobPosting | null {
  if (!raw.job_id || !raw.job_title) return null

  const description = (raw.job_description ?? '').trim()
  if (description.length < 30) return null

  const locationText = [
    raw.job_city ?? '',
    raw.job_state ?? '',
    raw.job_is_remote ? 'remote' : '',
  ].join(' ')

  // The title says more than the search that found it, so the query is only a fallback
  const titleIndustry = mapIndustry(raw.job_title)
  const industry = titleIndustry !== 'other'
    ? titleIndustry
    : mapIndustry(`${raw.employer_company_type ?? ''} ${queryHint}`)

  // Salary: JSearch sometimes returns annual figures — convert to monthly
  let salaryMin = raw.job_min_salary ?? undefined
  let salaryMax = raw.job_max_salary ?? undefined
  const period = raw.job_salary_period ?? ''
  if (period === 'YEAR') {
    if (salaryMin !== undefined) salaryMin = Math.round(salaryMin / 12)
    if (salaryMax !== undefined) salaryMax = Math.round(salaryMax / 12)
  }
  // Drop non-MYR salary data — it's not useful for Malaysian market analysis
  const isMyr = !raw.job_salary_currency || raw.job_salary_currency === 'MYR'
  if (!isMyr) { salaryMin = undefined; salaryMax = undefined }

  return {
    id: `jsearch-${raw.job_id}`,
    title: raw.job_title,
    company: raw.employer_name ?? 'Unknown',
    industry,
    city: mapCity(locationText),
    seniority: inferSeniority(raw.job_title),
    rawDescription: description.slice(0, 3000),
    postedAt: raw.job_posted_at_datetime_utc
      ? raw.job_posted_at_datetime_utc.split('T')[0]
      : new Date().toISOString().split('T')[0],
    source: 'jsearch',
    ...(salaryMin !== undefined && { salaryMin }),
    ...(salaryMax !== undefined && { salaryMax }),
  }
}

// ── API fetch ─────────────────────────────────────────────────────────────────
async function fetchPage(query: string, page: number, apiKey: string): Promise<JSearchJob[]> {
  const params = new URLSearchParams({
    query,
    page: String(page),
    num_pages: '1',
    country: 'my',
    date_posted: 'month',
  })

  const res = await fetch(`https://${JSEARCH_HOST}/search?${params}`, {
    headers: {
      'X-RapidAPI-Key': apiKey,
      'X-RapidAPI-Host': JSEARCH_HOST,
    },
    signal: AbortSignal.timeout(20000),
  })

  if (res.status === 429) throw new Error('RATE_LIMITED')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  const json = await res.json() as JSearchResponse
  if (json.status === 'ERROR') throw new Error(`JSearch error: ${JSON.stringify(json.error)}`)

  return json.data ?? []
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  const apiKey = process.env.JSEARCH_API_KEY ?? ''
  if (!apiKey) {
    console.error('❌ JSEARCH_API_KEY not set.')
    console.error('   Get a free key at https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch')
    process.exit(1)
  }

  const limit = numberArg('--limit', 100)
  const maxPages = numberArg('--pages', 3)

  console.log('🌐 SignalMap — JSearch Malaysia Job Fetcher')
  console.log(`   Queries   : ${SEARCH_QUERIES.length} (industry-spread)`)
  console.log(`   Pages/q   : up to ${maxPages}`)
  console.log(`   Limit     : ${limit} new postings\n`)

  const collected: JobPosting[] = []

  for (const query of SEARCH_QUERIES) {
    if (collected.length >= limit) break
    console.log(`🔍 "${query}"`)

    for (let page = 1; page <= maxPages && collected.length < limit; page++) {
      process.stdout.write(`   Page ${page}/${maxPages} ... `)
      try {
        const rawJobs = await fetchPage(query, page, apiKey)
        const mapped = rawJobs
          .map(j => mapJob(j, query))
          .filter((j): j is JobPosting => j !== null)
        collected.push(...mapped)
        console.log(`${mapped.length} jobs  (running: ${collected.length})`)
        if (rawJobs.length === 0) { console.log('   No more results.\n'); break }
      } catch (err) {
        const msg = errorMessage(err)
        console.log(`✗ ${msg}`)
        if (msg === 'RATE_LIMITED') {
          console.log('   Rate limited — waiting 10s...')
          await sleep(10000)
        }
      }
      await sleep(RATE_LIMIT_MS)
    }
  }

  saveNewJobs(collected, limit)
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
