import * as fs from 'node:fs'
import * as path from 'node:path'
import type { JobPosting } from '@/lib/types'
import rawSeedJobs from '@/lib/data/seed-jobs.json'

export function loadSeedJobs(): JobPosting[] {
  return rawSeedJobs as unknown as JobPosting[]
}

export function loadScrapedJobs(): JobPosting[] {
  const filePath = path.join(process.cwd(), 'lib', 'data', 'scraped-jobs.json')
  if (!fs.existsSync(filePath)) return []
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as JobPosting[]
  } catch (error) {
    // Fall back to the seed jobs, but say so: a corrupt file must not look like an empty one.
    console.error('[pipeline] scraped-jobs.json could not be read, using seed jobs only', error)
    return []
  }
}
