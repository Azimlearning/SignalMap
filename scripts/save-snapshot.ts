/**
 * Saves a daily skill-demand snapshot for historical trend tracking (A-P1-05).
 *
 * Usage:
 *   npx tsx scripts/save-snapshot.ts [--date YYYY-MM-DD]
 *
 * Reads all jobs from lib/data/ (seed + scraped), computes current skill demand
 * counts, and writes a dated snapshot to lib/data/history/YYYY-MM-DD.json.
 *
 * The dashboard compares the newest snapshot with the one 30 snapshots earlier.
 *
 * Run this script after scraping:
 *   npx tsx scripts/scrape-myfuturejobs.ts
 *   npx tsx scripts/extract-skills.ts
 *   npx tsx scripts/save-snapshot.ts   ← this file
 */
import * as path from 'node:path'
import type { SkillSnapshot } from '../lib/pipeline/history'
import type { JobPosting } from '../lib/types'
import { HISTORY_DIR, readJobs, SCRAPED_PATH, SEED_PATH, textArg, writeJson } from './lib/shared'

const MIN_CONFIDENCE = 0.7

function computeSkillCounts(jobs: JobPosting[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const job of jobs) {
    // Older snapshots have no AI-read skills, so counting them now would look like a jump in demand
    if (!job.extractedSkills || job.skillsFrom === 'ai') continue
    const seen = new Set<string>()
    for (const skill of job.extractedSkills) {
      if (skill.confidence < MIN_CONFIDENCE || seen.has(skill.name)) continue
      seen.add(skill.name)
      counts[skill.name] = (counts[skill.name] ?? 0) + 1
    }
  }
  return counts
}

function main() {
  const date = textArg('--date') ?? new Date().toISOString().split('T')[0]
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    console.error(`❌ --date must be YYYY-MM-DD, got "${date}"`)
    process.exit(1)
  }

  console.log(`📸 SignalMap — Saving skill snapshot for ${date}`)

  const jobs = [...readJobs(SEED_PATH), ...readJobs(SCRAPED_PATH)]
  if (jobs.length === 0) {
    console.error('❌ No jobs found. Run the scrapers first.')
    process.exit(1)
  }

  const skills = computeSkillCounts(jobs)
  const topSkillCount = Object.keys(skills).length
  console.log(`   Jobs loaded    : ${jobs.length}`)
  console.log(`   Unique skills  : ${topSkillCount}`)

  const snapshot: SkillSnapshot = {
    date,
    totalJobs: jobs.length,
    skills,
  }

  const outPath = path.join(HISTORY_DIR, `${date}.json`)
  writeJson(outPath, snapshot)

  console.log(`\n✅ Snapshot saved: ${outPath}`)
  console.log(`   Top 5 skills:`)
  Object.entries(skills)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .forEach(([name, count]) => console.log(`     ${name}: ${count} postings`))
}

main()
