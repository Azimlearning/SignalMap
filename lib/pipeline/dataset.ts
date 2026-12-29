import type { JobPosting, PipelineStatus } from '@/lib/types'
import { listSnapshotDates } from './history'
import { loadScrapedJobs, loadSeedJobs } from './loader'
import { transformJobs } from './transformer'

interface Dataset {
  jobs: JobPosting[]
  seedJobs: number
  uniqueSkills: number
}

// scraped-jobs.json is about 11 MB and only changes with a deploy, so parse it once per
// server process. Restart `npm run dev` after running the pipeline scripts.
let dataset: Dataset | null = null

function getDataset(): Dataset {
  if (!dataset) {
    const seed = loadSeedJobs()
    const jobs = transformJobs([...seed, ...loadScrapedJobs()])
    const skills = new Set(jobs.flatMap(job => job.extractedSkills?.map(s => s.name) ?? []))
    dataset = { jobs, seedJobs: seed.length, uniqueSkills: skills.size }
  }
  return dataset
}

export function getJobs(): JobPosting[] {
  return getDataset().jobs
}

export function getPipelineStatus(): PipelineStatus {
  const { jobs, seedJobs, uniqueSkills } = getDataset()
  const snapshotDates = listSnapshotDates()
  const scrapedJobs = jobs.length - seedJobs
  return {
    seedJobs,
    scrapedJobs,
    totalJobs: jobs.length,
    uniqueSkills,
    snapshotDates,
    latestSnapshot: snapshotDates.at(-1) ?? null,
    dataFreshness: scrapedJobs > 0 ? 'live' : 'seed-only',
  }
}
