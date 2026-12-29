// Helpers shared by the data scripts.
import * as fs from 'node:fs'
import * as path from 'node:path'
import type { JobPosting } from '../../lib/types'

const ROOT = path.resolve(__dirname, '../..')
export const SEED_PATH = path.join(ROOT, 'lib/data/seed-jobs.json')
export const SCRAPED_PATH = path.join(ROOT, 'lib/data/scraped-jobs.json')
export const HISTORY_DIR = path.join(ROOT, 'lib/data/history')

export const RATE_LIMIT_MS = 1100
export const USER_AGENT = 'SignalMap-Research/1.0 (hackathon research project)'

// Next.js loads .env.local for the app, but plain scripts have to do it themselves.
export function loadEnvLocal(): void {
  const envPath = path.join(ROOT, '.env.local')
  if (!fs.existsSync(envPath)) return
  for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim()
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function textArg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag)
  return i === -1 ? undefined : process.argv[i + 1]
}

export function numberArg(flag: string, fallback: number): number {
  const value = Number.parseInt(textArg(flag) ?? '', 10)
  return Number.isNaN(value) ? fallback : Math.max(1, value)
}

export function readJobs(filePath: string): JobPosting[] {
  return fs.existsSync(filePath) ? (JSON.parse(fs.readFileSync(filePath, 'utf-8')) as JobPosting[]) : []
}

// Writes to a temporary file first, so an interrupted run cannot leave half a dataset behind.
export function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tempPath = `${filePath}.tmp`
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2))
  fs.renameSync(tempPath, filePath)
}

// Adds postings whose id is new, both against the file and within this batch.
export function mergeNewJobs(existing: JobPosting[], collected: JobPosting[], limit: number): JobPosting[] {
  const seen = new Set(existing.map(job => job.id))
  const fresh: JobPosting[] = []
  for (const job of collected) {
    if (fresh.length >= limit) break
    if (seen.has(job.id)) continue
    seen.add(job.id)
    fresh.push(job)
  }
  return fresh
}

export function saveNewJobs(collected: JobPosting[], limit: number): void {
  const existing = readJobs(SCRAPED_PATH)
  const fresh = mergeNewJobs(existing, collected, limit)
  if (fresh.length > 0) writeJson(SCRAPED_PATH, [...existing, ...fresh])

  console.log(`\n✅ Done!`)
  console.log(`   New jobs added : ${fresh.length}`)
  console.log(`   Total in file  : ${existing.length + fresh.length}`)
  if (fresh.length > 0) {
    console.log('\n📝 Next:')
    console.log('   npm run extract    ← AI skill extraction for postings without skills')
    console.log('   npm run snapshot   ← save the trend snapshot')
  }
}
