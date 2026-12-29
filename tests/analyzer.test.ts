import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyzeFit } from '@/lib/analyzer/fit'
import { mergeNarrative } from '@/lib/claude/analyzer'
import { isAiPaused, noteAiFailure, parseJsonReply } from '@/lib/claude/client'
import { parseSkills } from '@/lib/claude/extractor'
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

test('AI calls pause after an account error, not after a hiccup', () => {
  const now = Date.now()
  noteAiFailure({ status: 500 }, now)
  assert.equal(isAiPaused(now), false)
  noteAiFailure({ status: 402 }, now)
  assert.equal(isAiPaused(now + 1), true)
  assert.equal(isAiPaused(now + 11 * 60_000), false)
})

test('extracted skills are validated', () => {
  const skills = parseSkills({
    skills: [
      { name: 'SQL', category: 'data-analytics', confidence: 1.4, frequency: 0 },
      { name: '', category: 'tool', confidence: 1, frequency: 1 },
      { name: 'X', category: 'nonsense', confidence: 1, frequency: 1 },
    ],
  })
  assert.deepEqual(skills, [{ name: 'SQL', category: 'data-analytics', confidence: 1, frequency: 1 }])
  assert.throws(() => parseSkills({}))
})
