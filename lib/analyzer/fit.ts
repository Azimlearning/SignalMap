import type {
  CandidateAnalysis, Industry, JobPosting, MissingSkill, RecommendedRole, SkillCategory,
} from '@/lib/types'
import { INDUSTRY_LABELS } from '@/lib/labels'
import { cleanTitle } from '@/lib/pipeline/normalize'
import { skillKey } from '@/lib/pipeline/skills'
import { average, increment, topKeys } from '@/lib/pipeline/stats'
import { formatSalary } from '@/lib/utils'

// Scores a candidate against the postings most like their profile. Everything here comes from
// posting data, so the result is the same with or without the AI narrative.

const CLOSEST_POSTINGS = 40     // score and gaps
const ROLE_POOL = 150           // wider pool, so role titles repeat often enough to group
const CORE_SKILLS = 10          // the most requested skills in a group of postings
const MIN_SKILLS_IN_POSTING = 4 // shorter lists make 100% matches meaningless

// Rough weeks to a working level, by kind of skill
const LEARNING_WEEKS: Record<SkillCategory, number> = {
  'programming-language': 10,
  'framework-library': 6,
  'cloud-devops': 8,
  'data-analytics': 5,
  design: 6,
  management: 6,
  'soft-skill': 4,
  'domain-knowledge': 6,
  certification: 12,
  tool: 3,
}

interface SkillStat {
  name: string
  category: SkillCategory
  postings: number
  rank: number
}

interface SkillIndex {
  stats: Map<string, SkillStat>
  profiles: Array<{ job: JobPosting; keys: string[] }>
}

interface Match {
  job: JobPosting
  keys: string[]
  similarity: number  // cosine similarity, rare skills weigh more
}

const indexCache = new WeakMap<JobPosting[], SkillIndex>()

function getIndex(jobs: JobPosting[]): SkillIndex {
  const cached = indexCache.get(jobs)
  if (cached) return cached

  const stats = new Map<string, SkillStat>()
  const profiles: SkillIndex['profiles'] = []
  for (const job of jobs) {
    const keys: string[] = []
    for (const { name, category } of job.extractedSkills ?? []) {
      const key = skillKey(name)
      keys.push(key)
      const stat = stats.get(key)
      if (stat) stat.postings++
      else stats.set(key, { name, category, postings: 1, rank: 0 })
    }
    if (keys.length >= MIN_SKILLS_IN_POSTING) profiles.push({ job, keys })
  }
  Array.from(stats.values())
    .sort((a, b) => b.postings - a.postings)
    .forEach((stat, i) => { stat.rank = i + 1 })

  const index = { stats, profiles }
  indexCache.set(jobs, index)
  return index
}

// Exact skill first; otherwise known skills named inside the input as whole words, so
// "advanced Excel" finds Excel but "R" never matches "Customer Service".
export function resolveSkill(input: string, stats: Map<string, { postings: number }>): string[] {
  const exact = skillKey(input)
  if (stats.has(exact)) return [exact]

  const words = input.toLowerCase().split(/[\s,/()]+/).filter(Boolean)
  const found: string[] = []
  for (let size = Math.min(4, words.length - 1); size > 0 && found.length === 0; size--) {
    for (let i = 0; i + size <= words.length; i++) {
      const key = skillKey(words.slice(i, i + size).join(' '))
      if (key.length >= 2 && (stats.get(key)?.postings ?? 0) >= 5) found.push(key)
    }
  }
  return found
}

export function analyzeFit(inputSkills: string[], jobs: JobPosting[]): CandidateAnalysis {
  const { stats, profiles } = getIndex(jobs)
  const nameOf = (key: string) => stats.get(key)?.name ?? key

  const candidate = new Set<string>()
  const unrecognisedSkills: string[] = []
  for (const input of inputSkills) {
    const keys = resolveSkill(input, stats)
    if (keys.length === 0) unrecognisedSkills.push(input)
    keys.forEach(key => candidate.add(key))
  }

  const matches = rankMatches(candidate, profiles, stats)
  const closest = matches.slice(0, CLOSEST_POSTINGS)
  const matchedSkills = Array.from(candidate)
    .sort((a, b) => (stats.get(a)?.rank ?? 0) - (stats.get(b)?.rank ?? 0))
    .map(nameOf)

  if (closest.length === 0) {
    return {
      inputSkills,
      matchScore: 0,
      matchedSkills,
      missingHighDemandSkills: [],
      recommendedRoles: [],
      marketPositioning:
        'Not enough postings mention these skills to score a fit. Check the spelling, or add broader skills such as Excel, Accounting or Project Management.',
      narrativeSource: 'data',
      closestPostings: 0,
      unrecognisedSkills,
    }
  }

  const { score: matchScore, core } = coverCoreSkills(closest, candidate)
  const missingHighDemandSkills = findGaps(closest, candidate, stats, profiles.length)
  const recommendedRoles = findRoles(matches.slice(0, ROLE_POOL), candidate)

  return {
    inputSkills,
    matchScore,
    matchedSkills,
    missingHighDemandSkills,
    recommendedRoles,
    marketPositioning: describe(closest, core, candidate, missingHighDemandSkills, recommendedRoles),
    narrativeSource: 'data',
    closestPostings: closest.length,
    unrecognisedSkills,
  }
}

// How much of the demand for a group's core skills the candidate covers. A skill that 30 of 40
// postings ask for counts more than one that 5 ask for.
function coverCoreSkills(group: Match[], candidate: Set<string>): { score: number; core: string[] } {
  const counts = new Map<string, number>()
  for (const { keys } of group) keys.forEach(key => increment(counts, key))
  const core = topKeys(counts, CORE_SKILLS)
  const demand = (keys: string[]) => keys.reduce((sum, key) => sum + (counts.get(key) ?? 0), 0)
  return { score: Math.round((demand(core.filter(key => candidate.has(key))) / demand(core)) * 100), core }
}

// Rare skills say more about a field than "Communication" does
function rarity(key: string, stats: SkillIndex['stats'], postings: number): number {
  return Math.log(1 + postings / (stats.get(key)?.postings ?? 1))
}

function rankMatches(
  candidate: Set<string>,
  profiles: SkillIndex['profiles'],
  stats: SkillIndex['stats'],
): Match[] {
  const weight = (key: string) => rarity(key, stats, profiles.length)
  const norm = (keys: Iterable<string>) =>
    Math.sqrt(Array.from(keys).reduce((sum, key) => sum + weight(key) ** 2, 0))
  const candidateNorm = norm(candidate)

  const matches: Match[] = []
  for (const { job, keys } of profiles) {
    const shared = keys.filter(key => candidate.has(key))
    if (shared.length === 0) continue
    const dot = shared.reduce((sum, key) => sum + weight(key) ** 2, 0)
    matches.push({ job, keys, similarity: dot / (candidateNorm * norm(keys)) })
  }
  return matches.sort((a, b) => b.similarity - a.similarity)
}

function findGaps(
  closest: Match[],
  candidate: Set<string>,
  stats: SkillIndex['stats'],
  postings: number,
): MissingSkill[] {
  const counts = new Map<string, number>()
  for (const { keys } of closest) {
    for (const key of keys) if (!candidate.has(key)) increment(counts, key)
  }
  const minCount = Math.max(1, Math.floor(closest.length * 0.1))
  const priority = new Map(
    Array.from(counts)
      .filter(([, count]) => count >= minCount)
      .map(([key, count]) => [key, count * rarity(key, stats, postings)]),
  )

  return topKeys(priority, 5).map(key => {
    const stat = stats.get(key)
    return {
      name: stat?.name ?? key,
      demandRank: stat?.rank ?? stats.size,
      estimatedLearningWeeks: LEARNING_WEEKS[stat?.category ?? 'domain-knowledge'] ?? 6,
      resourceSuggestion: `Listed in ${counts.get(key)} of the ${closest.length} postings closest to your profile.`,
    }
  })
}

function findRoles(pool: Match[], candidate: Set<string>): RecommendedRole[] {
  const groups = new Map<string, Match[]>()
  for (const match of pool) {
    const title = cleanTitle(match.job.title)
    if (/^intern(ship)?$/i.test(title)) continue
    const group = Array.from(groups.keys()).find(t => t.toLowerCase() === title.toLowerCase()) ?? title
    groups.set(group, [...(groups.get(group) ?? []), match])
  }

  // Similarity decides; repeated titles get a small boost so one-off listings rank lower
  const score = (group: Match[]) =>
    (group.reduce((sum, m) => sum + m.similarity, 0) / group.length) * (1 + Math.log2(group.length) * 0.25)

  return Array.from(groups)
    .sort(([, a], [, b]) => score(b) - score(a))
    .slice(0, 3)
    .map(([title, group]) => {
      const skills = new Map<string, number>()
      const industries = new Map<Industry, number>()
      for (const { job } of group) {
        increment(industries, job.industry)
        for (const { name } of job.extractedSkills ?? []) increment(skills, name)
      }
      return {
        title,
        matchPercentage: coverCoreSkills(group, candidate).score,
        industry: topKeys(industries, 1)[0],
        salaryRange: formatSalary(
          average(group.map(m => m.job.salaryMin)),
          average(group.map(m => m.job.salaryMax)),
        ),
        topRequiredSkills: topKeys(skills, 3),
      }
    })
}

function describe(
  closest: Match[],
  core: string[],
  candidate: Set<string>,
  gaps: MissingSkill[],
  roles: RecommendedRole[],
): string {
  const industries = new Map<Industry, number>()
  for (const { job } of closest) if (job.industry !== 'other') increment(industries, job.industry)
  const [field] = topKeys(industries, 1)
  const isClearField = field && (industries.get(field) ?? 0) >= closest.length * 0.4

  const sentences = [
    isClearField
      ? `Your skills sit closest to ${INDUSTRY_LABELS[field].toLowerCase()} roles${roles[0] ? `, such as ${roles[0].title}` : ''}.`
      : roles[0] ? `Your skills sit closest to roles such as ${roles[0].title}.` : '',
    `Of the ${core.length} skills the ${closest.length} most similar postings ask for most, you have ${core.filter(key => candidate.has(key)).length}.`,
    gaps[0] ? `${gaps[0].name} is the best one to add next.` : '',
  ]
  return sentences.filter(Boolean).join(' ')
}
