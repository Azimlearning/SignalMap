/**
 * Wobb.my (Hiredly) Malaysia job scraper
 *
 * Usage:
 *   npx tsx scripts/scrape-myfuturejobs.ts [--limit 100] [--pages 10]
 *
 * Scrapes public job listings from Wobb.my (Malaysian startup-focused job board).
 * No API key required. Extracts from __NEXT_DATA__ — no JS execution needed.
 * Rate limited to 1.1 req/sec.
 *
 * Skills are pre-extracted in the page JSON — no AI call needed for Wobb jobs.
 * Appends new postings to lib/data/scraped-jobs.json.
 *
 * NOTE: MYFutureJobs.gov.my pivoted to a WordPress event/job-fair site in 2025;
 * its old /api/vacancy endpoint no longer exists. This scraper now targets Wobb.my.
 */
import type { ExtractedSkill, JobPosting, Seniority, SkillCategory } from '../lib/types'
import { classifyIndustry, mapCity, parseSalaryRange } from '../lib/pipeline/normalize'
import { errorMessage, numberArg, RATE_LIMIT_MS, saveNewJobs, sleep, USER_AGENT } from './lib/shared'

const BASE_URL = 'https://wobb.my'

function mapSeniority(careerLevel: string): Seniority {
  const l = careerLevel.toLowerCase()
  if (/senior|principal|director|specialist/.test(l)) return 'senior'
  if (/manager|lead|head|vp|vice.president/.test(l)) return 'lead'
  if (/junior|entry|internship|intern|fresh|graduate/.test(l)) return 'junior'
  return 'mid' // "Junior Executive" → mid for our purposes
}

// Map Wobb skill categories to our ExtractedSkill category type
function categoriseSkill(name: string): SkillCategory {
  const n = name.toLowerCase()
  if (/python|java|javascript|typescript|c\+\+|c#|php|ruby|go|swift|kotlin|rust|r\b/.test(n)) return 'programming-language'
  if (/react|angular|vue|node|django|spring|flutter|laravel|express/.test(n)) return 'framework-library'
  if (/aws|azure|gcp|docker|kubernetes|terraform|ci\/cd|devops|linux/.test(n)) return 'cloud-devops'
  if (/sql|excel|power.bi|tableau|data|analytics|machine.learning|ai/.test(n)) return 'data-analytics'
  if (/figma|photoshop|illustrator|design|ui|ux/.test(n)) return 'design'
  if (/management|leadership|agile|scrum|project/.test(n)) return 'management'
  if (/communication|teamwork|problem|critical|interpersonal/.test(n)) return 'soft-skill'
  return 'domain-knowledge'
}

// ── Wobb.my page types ────────────────────────────────────────────────────────
interface WobbSkill { name: string }
interface WobbCompany { name?: string; displayName?: string }
interface WobbJob {
  id: string
  title?: string
  stateRegion?: string
  location?: string
  salary?: string
  careerLevel?: string
  skills?: WobbSkill[]
  gptSummary?: string
  gptSummaryMs?: string
  activeAt?: string
  slug?: string
  company?: WobbCompany | string
  aggregatedCompanyName?: string
  minYearsExperience?: number
  maxYearsExperience?: number
}

interface WobbNextData {
  props?: {
    pageProps?: {
      jobs?: WobbJob[]
    }
  }
}

// ── Extraction ────────────────────────────────────────────────────────────────
function extractNextData(html: string): WobbNextData | null {
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)
  if (!m?.[1]) return null
  try { return JSON.parse(m[1]) as WobbNextData } catch { return null }
}

function mapJob(raw: WobbJob): JobPosting | null {
  if (!raw.id || !raw.title) return null

  const description = (raw.gptSummary ?? raw.gptSummaryMs ?? '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
  if (description.length < 20) return null

  const companyName = typeof raw.company === 'string'
    ? raw.company
    : (raw.company?.displayName ?? raw.company?.name ?? raw.aggregatedCompanyName ?? 'Unknown')

  const location = [raw.stateRegion ?? '', raw.location ?? ''].join(' ').trim()

  const salary = parseSalaryRange(raw.salary ?? '')

  const skills: ExtractedSkill[] = (raw.skills ?? []).map(s => ({
    name: s.name,
    category: categoriseSkill(s.name),
    confidence: 0.95,
    frequency: 1,
  }))

  return {
    id: `wobb-${raw.id}`,
    title: raw.title,
    company: companyName,
    industry: classifyIndustry(raw.title, skills.map(s => s.name)),
    city: mapCity(location),
    seniority: mapSeniority(raw.careerLevel ?? ''),
    rawDescription: description.slice(0, 3000),
    extractedSkills: skills,
    postedAt: raw.activeAt ? raw.activeAt.split('T')[0] : new Date().toISOString().split('T')[0],
    source: 'wobb',
    ...(salary.min !== undefined && { salaryMin: salary.min }),
    ...(salary.max !== undefined && { salaryMax: salary.max }),
  }
}

async function fetchPage(page: number): Promise<WobbJob[]> {
  const url = `${BASE_URL}/jobs?page=${page}`
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-MY,en;q=0.9',
    },
    signal: AbortSignal.timeout(25000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const html = await res.text()
  const nd = extractNextData(html)
  return nd?.props?.pageProps?.jobs ?? []
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  const limit = numberArg('--limit', 100)
  const maxPages = numberArg('--pages', 5)

  console.log('🔍 SignalMap — Wobb.my Scraper (Malaysian Jobs)')
  console.log(`   Target : ≤${limit} postings from ≤${maxPages} pages`)
  console.log(`   Note   : Skills pre-extracted — no AI call needed\n`)

  const collected: JobPosting[] = []

  for (let page = 1; page <= maxPages && collected.length < limit; page++) {
    process.stdout.write(`📄 Page ${page}/${maxPages} ... `)
    try {
      const rawJobs = await fetchPage(page)
      const mapped = rawJobs
        .map(mapJob)
        .filter((j): j is JobPosting => j !== null)
      collected.push(...mapped)
      console.log(`${mapped.length} jobs (total: ${collected.length})`)
      if (rawJobs.length === 0) { console.log('   No more results.\n'); break }
    } catch (err) {
      console.log(`✗ ${errorMessage(err)}`)
    }
    await sleep(RATE_LIMIT_MS)
  }

  saveNewJobs(collected, limit)
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
