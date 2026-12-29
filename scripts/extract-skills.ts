/**
 * Batch skill extraction script — processes seed-jobs.json and scraped-jobs.json.
 * Usage: npx tsx scripts/extract-skills.ts
 *
 * Prompts for confirmation before processing seed jobs.
 * Scraped jobs (from fetch-jsearch / scrapers) are processed automatically.
 */
import * as readline from 'node:readline'
import { errorMessage, loadEnvLocal, readJobs, SCRAPED_PATH, SEED_PATH, sleep, writeJson } from './lib/shared'

const MAX_FAILURES_IN_A_ROW = 3

function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise(resolve => rl.question(question, ans => { rl.close(); resolve(ans) }))
}

async function processFile(filePath: string, requireConfirm: boolean): Promise<number> {
  const jobs = readJobs(filePath)
  if (jobs.length === 0) return 0
  const needsExtraction = jobs.filter(j => !j.extractedSkills || j.extractedSkills.length === 0)

  if (needsExtraction.length === 0) {
    console.log(`   ✅ All ${jobs.length} jobs already have skills.`)
    return 0
  }

  console.log(`   ${needsExtraction.length} of ${jobs.length} jobs need extraction.`)

  if (requireConfirm) {
    const answer = await prompt('Extract skills using AI? (y/n) ')
    if (answer.toLowerCase() !== 'y') { console.log('   Skipped.'); return 0 }
  }

  // Imported here because the AI client reads its key when it loads, after loadEnvLocal()
  const { extractSkillsFromJD } = await import('../lib/claude/extractor')

  let processed = 0
  let failures = 0
  for (const job of needsExtraction) {
    try {
      process.stdout.write(`   [${processed + 1}/${needsExtraction.length}] ${job.id}... `)
      job.extractedSkills = await extractSkillsFromJD(job.rawDescription)
      console.log(`✓ ${job.extractedSkills.length} skills`)
      processed++
      failures = 0
      await sleep(1000)
    } catch (err) {
      console.log(`✗ ${errorMessage(err)}`)
      failures++
      if (failures >= MAX_FAILURES_IN_A_ROW) {
        console.error(`   Stopping: ${failures} failures in a row. Check the OpenRouter key and credits.`)
        process.exitCode = 1
        break
      }
    }
  }

  if (processed > 0) writeJson(filePath, jobs)
  return processed
}

async function main() {
  loadEnvLocal()
  console.log('🔬 SignalMap — Skill Extraction\n')

  console.log('📁 seed-jobs.json')
  const seedCount = await processFile(SEED_PATH, true)

  console.log('\n📁 scraped-jobs.json')
  const scrapedCount = await processFile(SCRAPED_PATH, false)

  const total = seedCount + scrapedCount
  if (total > 0) {
    console.log(`\n✅ Done. Extracted skills for ${total} job(s).`)
  } else if (!process.exitCode) {
    console.log('\n✅ Nothing to process.')
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
