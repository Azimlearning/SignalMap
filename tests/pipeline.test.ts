import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeHeatmap, computeSkillDemand, getTrendingSkills, getTrendResponse } from '@/lib/pipeline/aggregator'
import { computeCareerPaths } from '@/lib/pipeline/career-paths'
import { getJobs, getPipelineStatus } from '@/lib/pipeline/dataset'
import { computeTrend, normalizeSnapshot, windowDates } from '@/lib/pipeline/history'
import { classifyIndustry, cleanTitle, inferSeniority, isPlausibleMonthlySalary, parseSalaryRange } from '@/lib/pipeline/normalize'
import { skillKey } from '@/lib/pipeline/skills'
import { transformJobs } from '@/lib/pipeline/transformer'
import type { JobPosting } from '@/lib/types'

function job(id: string, skills: string[], extra: Partial<JobPosting> = {}): JobPosting {
  return {
    id, title: 'Analyst', company: 'Acme', industry: 'finance', city: 'penang', seniority: 'mid',
    rawDescription: '', postedAt: '2026-10-01', source: 'seed',
    extractedSkills: skills.map(name => ({ name, category: 'tool', confidence: 0.9, frequency: 1 })),
    ...extra,
  }
}

test('different spellings of a skill share one key', () => {
  assert.equal(skillKey('Microsoft Excel'), skillKey('excel'))
  assert.equal(skillKey('Python (Programming Language)'), skillKey('Python'))
  assert.notEqual(skillKey('Java'), skillKey('JavaScript'))
})

test('transformJobs removes repeated ids, merges spellings and drops impossible pay', () => {
  const jobs = transformJobs([
    job('a', ['Communication']),
    job('a', ['communication', 'Communication'], { salaryMin: 100, salaryMax: 4000 }),
    job('b', ['Communication'], { salaryMin: 3000, salaryMax: 4000 }),
  ])
  assert.equal(jobs.length, 2)
  assert.deepEqual(jobs.map(j => j.extractedSkills?.length), [1, 1])
  assert.deepEqual(jobs.map(j => j.salaryMin), [undefined, 3000])
})

test('marketing roles are not technology, and word stems match', () => {
  assert.equal(classifyIndustry('Digital Marketing Intern', ['Digital Marketing', 'Content Creation']), 'marketing')
  assert.equal(classifyIndustry('Guest Experience Expert'), 'hospitality')
  assert.equal(classifyIndustry('Graphic Designer'), 'creative')
  assert.equal(classifyIndustry('Human Resources Intern'), 'business')
  assert.equal(classifyIndustry('Sales Engineer'), 'engineering')
  assert.equal(classifyIndustry('University Intern'), 'other')
  assert.equal(classifyIndustry('Senior Software Engineer'), 'technology')
  assert.equal(classifyIndustry('Accountant'), 'finance')
  assert.equal(classifyIndustry('Finance Executive'), 'finance')
  assert.equal(classifyIndustry('Executive', ['Accounting', 'Accounts Payable', 'Excel']), 'finance')
})

test('salary text is parsed into monthly numbers', () => {
  assert.deepEqual(parseSalaryRange('RM 3,000 - RM 4,500'), { min: 3000, max: 4500 })
  assert.deepEqual(parseSalaryRange('3k - 4.5k'), { min: 3000, max: 4500 })
  assert.deepEqual(parseSalaryRange('Competitive'), {})
  assert.equal(isPlausibleMonthlySalary(47_500, 67_150), false)
  assert.equal(isPlausibleMonthlySalary(2500, 4000), true)
})

test('titles are cleaned so repeats group together', () => {
  assert.equal(cleanTitle('BARISTA'), 'Barista')
  assert.equal(cleanTitle('Internship Marketing'), 'Marketing Intern')
  assert.equal(cleanTitle('05 - Associate Engineer (Penang)'), 'Associate Engineer')
})

test('internships are junior, whatever else the title or source says', () => {
  assert.equal(inferSeniority("Internship, Manager's Office"), 'junior')
  assert.equal(inferSeniority('Internal Audit Manager'), 'lead')
  assert.equal(transformJobs([job('a', [], { title: 'Finance Intern', seniority: 'mid' })])[0].seniority, 'junior')
})

test('one employer reposting a role does not set the example title', () => {
  const reposts = ['a', 'b', 'c'].map(id => job(id, [], { title: 'Flight Data Executive', company: 'Airline' }))
  const others = ['d', 'e'].map(id => job(id, [], { title: 'Accountant', company: id }))
  const [finance] = computeCareerPaths([...reposts, ...others])
  assert.equal(finance.levels[0].topTitles[0], 'Accountant')
  assert.equal(finance.levels[0].jobCount, 5)
})

test('skill demand honours filters and uses postings with skills as the base', () => {
  const jobs = [job('a', ['SQL']), job('b', ['SQL', 'Excel'], { city: 'johor' }), job('c', [])]
  const [sql] = computeSkillDemand(jobs)
  assert.equal(sql.postingCount, 2)
  assert.equal(sql.percentageOfTotal, 100)
  assert.deepEqual(computeSkillDemand(jobs, { city: 'penang' }).map(s => s.skillName), ['SQL'])
  assert.deepEqual(computeSkillDemand(jobs, { industry: 'retail' }), [])
})

test('growth of the whole dataset is not reported as a trend', () => {
  const before = normalizeSnapshot({ date: '2026-09-01', totalJobs: 100, skills: { Excel: 50, SQL: 50 } })
  const doubled = normalizeSnapshot({ date: '2026-10-01', totalJobs: 200, skills: { 'Microsoft Excel': 100, SQL: 100 } })
  assert.deepEqual(computeTrend(skillKey('Excel'), before, doubled), { trend: 'stable', trendPercentage: 0 })

  const shifted = normalizeSnapshot({ date: '2026-10-01', totalJobs: 200, skills: { Excel: 150, SQL: 50 } })
  assert.deepEqual(computeTrend(skillKey('Excel'), before, shifted), { trend: 'rising', trendPercentage: 50 })
  assert.equal(computeTrend(skillKey('SQL'), before, shifted).trend, 'falling')
})

test('skills with few postings get no percentage', () => {
  const a = normalizeSnapshot({ date: '2026-09-01', totalJobs: 10, skills: { Rust: 1, SQL: 99 } })
  const b = normalizeSnapshot({ date: '2026-10-01', totalJobs: 10, skills: { Rust: 5, SQL: 95 } })
  assert.deepEqual(computeTrend(skillKey('Rust'), a, b), { trend: 'stable' })
})

test('the trend window counts snapshots, so it spans a pause in collection', () => {
  assert.deepEqual(windowDates(['2026-10-04', '2026-10-05', '2026-10-06', '2026-12-29'], 3), ['2026-10-05', '2026-10-06', '2026-12-29'])
  assert.deepEqual(windowDates([]), [])
})

test('real dataset: totals agree and no trend is absurd', () => {
  const jobs = getJobs()
  assert.equal(getPipelineStatus().totalJobs, jobs.length)
  assert.equal(new Set(jobs.map(j => j.id)).size, jobs.length)

  const trending = getTrendingSkills(jobs, 8)
  assert.ok(trending.length > 0)
  assert.ok(trending.every(s => s.trend === 'rising' && Math.abs(s.trendPercentage ?? 0) < 200))
  assert.ok(getTrendResponse(jobs, 6).skills.every(s => s.series.length > 1))
})

test('real dataset: heatmap rows add up to the overall posting count', () => {
  const jobs = getJobs()
  const demand = new Map(computeSkillDemand(jobs, { limit: 12 }).map(s => [s.skillName, s.postingCount]))
  for (const { skillName, counts } of computeHeatmap(jobs).rows) {
    assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), demand.get(skillName))
  }
})

test('real dataset: career levels add up to the industry total', () => {
  for (const path of computeCareerPaths(getJobs())) {
    assert.equal(path.levels.reduce((sum, level) => sum + level.jobCount, 0), path.totalJobs)
  }
})
