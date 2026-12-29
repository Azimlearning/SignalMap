/**
 * Reads skills out of scraped postings whose source lists none, using free OpenRouter models.
 *
 * Usage: npx tsx scripts/extract-skills.ts [--limit 5000]
 *
 * Progress is saved as it goes, so it can be stopped and started again.
 */
import { errorMessage, loadEnvLocal, numberArg, readJobs, SCRAPED_PATH, SEED_PATH, writeJson } from './lib/shared'

const BATCH_SIZE = 80 // free accounts get 50 requests a day, so each one should count
const PARALLEL = 3
const MAX_FAILED_ROUNDS = 3

async function main() {
  loadEnvLocal()
  // Imported here because the AI client reads its key when it loads
  const { buildVocabulary, extractSkills } = await import('../lib/claude/extractor')

  const jobs = readJobs(SCRAPED_PATH)
  const waiting = jobs
    .filter(job => !job.extractedSkills?.length && job.skillsFrom !== 'ai')
    .slice(0, numberArg('--limit', 5000))
  console.log(`🔬 SignalMap — ${waiting.length} of ${jobs.length} scraped postings need skills\n`)
  if (waiting.length === 0) return

  const vocabulary = buildVocabulary([...readJobs(SEED_PATH), ...jobs])
  const batches = Array.from({ length: Math.ceil(waiting.length / BATCH_SIZE) }, (_, i) =>
    waiting.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE))

  let read = 0
  let withSkills = 0
  let failedRounds = 0
  for (let i = 0; i < batches.length; i += PARALLEL) {
    const round = batches.slice(i, i + PARALLEL)
    const results = await Promise.allSettled(round.map(batch => extractSkills(batch, vocabulary)))
    results.forEach((result, r) => {
      if (result.status === 'rejected') {
        console.log(`   ✗ ${errorMessage(result.reason).slice(0, 300)}`)
        return
      }
      result.value.forEach((skills, j) => {
        round[r][j].extractedSkills = skills
        round[r][j].skillsFrom = 'ai'
        if (skills.length > 0) withSkills++
      })
      read += round[r].length
    })

    if (results.every(result => result.status === 'rejected')) {
      failedRounds++
      if (failedRounds >= MAX_FAILED_ROUNDS) {
        console.error('   Stopping: no free model is answering. The daily free allowance may be used up; run this again tomorrow, or check OPENROUTER_API_KEY.')
        process.exitCode = 1
        break
      }
    } else {
      failedRounds = 0
      writeJson(SCRAPED_PATH, jobs)
    }
    console.log(`   ${read} of ${waiting.length} read, ${withSkills} with skills`)
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
