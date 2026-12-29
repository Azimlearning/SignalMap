import assert from 'node:assert/strict'
import { test } from 'node:test'
import { POST as analyze } from '@/app/api/analyze/route'
import { GET as getCareerPaths } from '@/app/api/data/career-paths/route'
import { GET as getIndustries } from '@/app/api/data/industries/route'
import { GET as getSkills } from '@/app/api/data/skills/route'
import { GET as getTrend } from '@/app/api/data/trend/route'
import { GET as getTrending } from '@/app/api/data/trending/route'
import { GET as getStatus } from '@/app/api/pipeline/refresh/route'
import type { ApiResponse, JobPosting, SkillDemand } from '@/lib/types'
import { mergeNewJobs } from '@/scripts/lib/shared'

const get = (query = '') => new Request(`http://localhost/${query}`)
const post = (body: string) => analyze(new Request('http://localhost/api/analyze', { method: 'POST', body }))

test('every data route answers with success and is cacheable', async () => {
  const responses = await Promise.all([
    getSkills(get('?limit=5')), getTrending(get()), getTrend(get()),
    getIndustries(), getCareerPaths(), getStatus(),
  ])
  for (const response of responses) {
    assert.equal(response.status, 200)
    assert.match(response.headers.get('cache-control') ?? '', /s-maxage/)
    assert.equal(((await response.json()) as ApiResponse<unknown>).success, true)
  }
})

test('limits are clamped and a bad limit uses the default', async () => {
  const count = async (query: string) =>
    ((await (await getSkills(get(query))).json()) as ApiResponse<SkillDemand[]>).data.length
  assert.equal(await count('?limit=abc'), 20)
  assert.equal(await count('?limit=0'), 1)
  assert.equal(await count('?limit=9999'), 100)
})

test('unknown filter values get a clear 400', async () => {
  const response = await getSkills(get('?industry=bogus'))
  assert.equal(response.status, 400)
  assert.match(((await response.json()) as ApiResponse<null>).error ?? '', /Unknown industry/)
})

test('analyze rejects bad input with 400, never 500', async () => {
  for (const body of ['not json', '{}', '{"skills":[]}', '{"skills":[1,"  "]}', 'null']) {
    const response = await post(body)
    assert.equal(response.status, 400, body)
    assert.equal(response.headers.get('cache-control'), 'no-store')
  }
})

test('analyze can skip the AI summary for an instant answer', async () => {
  const response = await post(JSON.stringify({ skills: ['Excel', 'SQL'], summary: false }))
  const { data } = await response.json() as { data: { narrativeSource: string; matchScore: number } }
  assert.equal(data.narrativeSource, 'data')
  assert.ok(data.matchScore > 0)
})

test('new jobs are de-duplicated against the file and within a batch', () => {
  const j = (id: string) => ({ id }) as JobPosting
  assert.deepEqual(mergeNewJobs([j('a')], [j('a'), j('b'), j('b'), j('c'), j('d')], 2).map(x => x.id), ['b', 'c'])
})
