/**
 * Reads skills out of scraped postings whose source lists none, using free OpenRouter models.
 *
 * Usage: npx tsx scripts/extract-skills.ts [--limit 5000]
 *
 * Progress is saved as it goes, so it can be stopped and started again.
 */
import { errorMessage, loadEnvLocal, numberArg, readJobs, SCRAPED_PATH, SEED_PATH, writeJson } from './lib/shared'

const BATCH_SIZE = 20 // with 80 at a time, models gave unrelated ads the same few skills
const PARALLEL = 5
const MAX_FAILURES = 15 // in a row, across all workers
const REST_MS = 30_000 // models that fail rest for a minute, so asking again at once is no use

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
  let failuresInARow = 0
  async function readBatches() {
    while (batches.length > 0 && failuresInARow < MAX_FAILURES) {
      const batch = batches.shift()!
      try {
        const lists = await extractSkills(batch, vocabulary)
        lists.forEach((skills, i) => {
          batch[i].extractedSkills = skills
          batch[i].skillsFrom = 'ai'
          if (skills.length > 0) withSkills++
        })
        read += batch.length
        failuresInARow = 0
        writeJson(SCRAPED_PATH, jobs)
        console.log(`   ${read} of ${waiting.length} read, ${withSkills} with skills`)
      } catch (error) {
        console.log(`   ✗ ${errorMessage(error).slice(0, 300)}`)
        batches.push(batch)
        failuresInARow++
        await new Promise(resolve => setTimeout(resolve, REST_MS))
      }
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, readBatches))

  if (batches.length > 0) {
    console.error('   Stopping: no free model is answering. The daily free allowance may be used up; run this again tomorrow, or check OPENROUTER_API_KEY.')
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
