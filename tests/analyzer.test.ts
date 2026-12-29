import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyzeFit } from '@/lib/analyzer/fit'
import { mergeNarrative } from '@/lib/claude/analyzer'
import { parseJsonReply } from '@/lib/claude/client'
import { buildVocabulary, parseSkillLists } from '@/lib/claude/extractor'
import { createRotation } from '@/lib/claude/rotation'
import { getJobs } from '@/lib/pipeline/dataset'

const jobs = getJobs()

test('a data profile matches data roles with real figures', () => {
  const result = analyzeFit(['Python', 'SQL', 'Excel', 'Power BI'], jobs)
  assert.deepEqual([...result.matchedSkills].sort(), ['Excel', 'Power BI', 'Python', 'SQL'])
  assert.ok(result.matchScore >= 35 && result.matchScore <= 100, `score was ${result.matchScore}`)
  assert.ok(result.recommendedRoles.some(r => /analyst/i.test(r.title)))
  assert.ok(result.missingHighDemandSkills.length > 0)
})

test('short skill names never match inside other words', () => {
  const { matchedSkills } = analyzeFit(['R', 'Go'], jobs)
  assert.deepEqual([...matchedSkills].sort(), ['Go', 'R'])
})

test('different people get different answers', () => {
  const barista = analyzeFit(['Coffee Making', 'Cashiering', 'Customer Service'], jobs)
  const engineer = analyzeFit(['AutoCAD', 'Site Supervision', 'Project Management'], jobs)
  assert.notDeepEqual(barista.recommendedRoles, engineer.recommendedRoles)
  assert.notDeepEqual(barista.missingHighDemandSkills, engineer.missingHighDemandSkills)
})

test('phrases resolve to the skill they name; nonsense is reported', () => {
  const result = analyzeFit(['advanced excel skills', 'asdfgh'], jobs)
  assert.deepEqual(result.matchedSkills, ['Excel'])
  assert.deepEqual(result.unrecognisedSkills, ['asdfgh'])
})

test('unknown skills alone give a clear empty result', () => {
  const result = analyzeFit(['asdfgh'], jobs)
  assert.equal(result.matchScore, 0)
  assert.equal(result.closestPostings, 0)
  assert.deepEqual(result.recommendedRoles, [])
})

test('the AI narrative cannot change scores, gaps or roles', () => {
  const base = analyzeFit(['Python', 'SQL', 'Excel'], jobs)
  const gap = base.missingHighDemandSkills[0]
  const merged = mergeNarrative(base, {
    marketPositioning: ' You fit data roles. ',
    matchScore: 99,
    learning: [
      { skill: gap.name.toUpperCase(), weeks: 7, suggestion: 'Take a short course.' },
      { skill: 'Invented Skill', weeks: 1, suggestion: 'x' },
      null,
    ],
  })
  assert.equal(merged.narrativeSource, 'ai')
  assert.equal(merged.marketPositioning, 'You fit data roles.')
  assert.equal(merged.matchScore, base.matchScore)
  assert.deepEqual(merged.recommendedRoles, base.recommendedRoles)
  assert.equal(merged.missingHighDemandSkills.length, base.missingHighDemandSkills.length)
  assert.equal(merged.missingHighDemandSkills[0].estimatedLearningWeeks, 7)
})

test('unusable AI replies are rejected so the data result is kept', () => {
  const base = analyzeFit(['Python'], jobs)
  assert.throws(() => mergeNarrative(base, { learning: [] }))
  assert.throws(() => mergeNarrative(base, null))
  assert.throws(() => parseJsonReply('Sorry, I cannot do that.'))
  assert.deepEqual(parseJsonReply('```json\n{"a":1}\n```'), { a: 1 })
})

test('AI-read skills need a name employers use and a quote that is really in the posting', () => {
  const vocabulary = buildVocabulary(jobs)
  const posting = (title: string, rawDescription: string) => ({ ...jobs[0], title, rawDescription })
  const pair = [posting('Clerk', 'Keep records in Excel.'), posting('Host', 'Good communication needed.')]
  const lists = parseSkillLists({
    1: { 'microsoft excel': 'records in Excel', 'Quantum Juggling': 'keep records', Teamwork: 'keep records', Sales: 'sell products', SQL: 7 },
    2: { Communication: 'Good communication' },
  }, pair, vocabulary)
  assert.deepEqual(lists.map(skills => skills.map(s => s.name.toLowerCase())), [['excel'], ['communication']])
  assert.throws(() => parseSkillLists({}, pair, vocabulary))
  assert.throws(() => parseSkillLists(null, pair, vocabulary))
  const lazy = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, { Sales: 'not in the posting' }]))
  assert.throws(() => parseSkillLists(lazy, Array(10).fill(pair[0]), vocabulary), /only 0 of 10/)
})

const LIMITS = { modelTimeoutMs: 100, totalTimeoutMs: 1000 }

test('free models take turns, and a failing one hands over and rests', async () => {
  let time = 0
  const rotation = createRotation(['a', 'b', 'c'], () => time)
  const asked: string[] = []
  const ask = async (model: string) => {
    asked.push(model)
    if (model === 'b') throw new Error('busy')
    return model
  }
  assert.equal(await rotation.run(ask, LIMITS), 'a')
  assert.equal(await rotation.run(ask, LIMITS), 'c')
  assert.equal(await rotation.run(ask, LIMITS), 'c')
  assert.equal(await rotation.run(ask, LIMITS), 'a')
  assert.deepEqual(asked, ['a', 'b', 'c', 'c', 'a'])
  time = 61_000
  assert.equal(await rotation.run(ask, LIMITS), 'c')
  assert.equal(asked.at(-2), 'b')
})

for (const [name, failure] of [
  ['a rejected key', Object.assign(new Error('bad key'), { status: 401 })],
  ['a used-up daily allowance', Object.assign(new Error('429 Rate limit exceeded: free-models-per-day'), { status: 429 })],
] as const) test(`${name} stops at once and pauses AI for a while`, async () => {
  let time = 0
  let calls = 0
  const rotation = createRotation(['a', 'b'], () => time)
  const ask = async () => { calls++; throw failure }
  await assert.rejects(rotation.run(ask, LIMITS))
  assert.equal(calls, 1)
  assert.equal(rotation.isAvailable(), false)
  time = 11 * 60_000
  assert.equal(rotation.isAvailable(), true)
})

test('the total time limit is respected', async () => {
  let time = 0
  const rotation = createRotation(['a', 'b', 'c'], () => time)
  const given: number[] = []
  const ask = async (_: string, timeout: number) => { given.push(timeout); time += 6_000; throw new Error('slow') }
  await assert.rejects(rotation.run(ask, { modelTimeoutMs: 6_000, totalTimeoutMs: 8_000 }))
  assert.deepEqual(given, [6_000, 2_000])
})
