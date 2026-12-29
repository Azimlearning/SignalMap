import { analyzeFit } from '@/lib/analyzer/fit'
import { BadRequestError, respond } from '@/lib/api/respond'
import { addNarrative } from '@/lib/claude/analyzer'
import { isAiAvailable } from '@/lib/claude/client'
import { getJobs } from '@/lib/pipeline/dataset'
import type { CandidateAnalysis } from '@/lib/types'

const MAX_SKILLS = 30
const MAX_SKILL_LENGTH = 60

interface AnalyzeInput {
  skills: string[]
  summary: boolean  // false skips the AI summary, for an instant answer
}

async function readInput(request: Request): Promise<AnalyzeInput> {
  const body = (await request.json().catch(() => null)) as { skills?: unknown; summary?: unknown } | null
  if (!Array.isArray(body?.skills)) throw new BadRequestError('Send a JSON body with a "skills" list.')

  const skills = (body.skills as unknown[])
    .filter((s): s is string => typeof s === 'string')
    .map(s => s.replace(/\s+/g, ' ').trim().slice(0, MAX_SKILL_LENGTH))
    .filter(Boolean)
  if (skills.length === 0) throw new BadRequestError('Add at least one skill to analyse.')
  return { skills: Array.from(new Set(skills)).slice(0, MAX_SKILLS), summary: body.summary !== false }
}

export function POST(request: Request): Promise<Response> {
  return respond<CandidateAnalysis>(async () => {
    const { skills, summary } = await readInput(request)
    const analysis = analyzeFit(skills, getJobs())
    if (!summary || !isAiAvailable() || analysis.closestPostings === 0) return analysis

    try {
      return await addNarrative(analysis)
    } catch (error) {
      console.warn('[analyze] AI narrative unavailable:', error instanceof Error ? error.message : error)
      return analysis
    }
  }, { cache: false })
}
