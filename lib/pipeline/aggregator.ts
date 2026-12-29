import type {
  City, HeatmapData, Industry, IndustryStat, JobPosting, Seniority, SkillDemand, TrendResponse,
} from '@/lib/types'
import { INDUSTRY_LABELS, NAMED_INDUSTRIES } from '@/lib/labels'
import { getTrendSeries, listSnapshotDates, withTrends } from './history'
import { average, increment, percentage, topKeys } from './stats'

const TRENDING_MIN_POSTINGS = 50

export interface SkillFilter {
  industry?: Industry | 'all'
  city?: City | 'all'
  seniority?: Seniority | 'all'
  limit?: number
  sort?: 'demand' | 'alpha'
}

// Demand per skill for the postings that match the filter. Percentages are of the postings
// that list skills, because the rest cannot say anything about demand.
export function computeSkillDemand(jobs: JobPosting[], filter: SkillFilter = {}): SkillDemand[] {
  const { industry = 'all', city = 'all', seniority = 'all', limit = 20, sort = 'demand' } = filter

  const matching = jobs.filter(job =>
    (job.extractedSkills?.length ?? 0) > 0 &&
    (industry === 'all' || job.industry === industry) &&
    (city === 'all' || job.city === city) &&
    (seniority === 'all' || job.seniority === seniority),
  )

  const postings = new Map<string, JobPosting[]>()
  for (const job of matching) {
    for (const { name } of job.extractedSkills ?? []) {
      const list = postings.get(name)
      if (list) list.push(job)
      else postings.set(name, [job])
    }
  }

  return Array.from(postings)
    .sort(([nameA, a], [nameB, b]) =>
      (sort === 'demand' ? b.length - a.length : 0) || nameA.localeCompare(nameB))
    .slice(0, limit)
    .map(([skillName, list]) => ({
      skillName,
      postingCount: list.length,
      percentageOfTotal: percentage(list.length, matching.length),
      industries: Array.from(new Set(list.map(job => job.industry))),
      cities: Array.from(new Set(list.map(job => job.city))),
      avgSalaryMin: average(list.map(job => job.salaryMin)),
      avgSalaryMax: average(list.map(job => job.salaryMax)),
      trend: 'stable',
    }))
}

export function getSkillDemand(jobs: JobPosting[], filter?: SkillFilter): SkillDemand[] {
  return withTrends(computeSkillDemand(jobs, filter))
}

export function getTrendingSkills(jobs: JobPosting[], limit = 5): SkillDemand[] {
  return getSkillDemand(jobs, { limit: Infinity })
    .filter(s => s.trend === 'rising' && s.postingCount >= TRENDING_MIN_POSTINGS)
    .sort((a, b) => (b.trendPercentage ?? 0) - (a.trendPercentage ?? 0))
    .slice(0, limit)
}

export function getTrendResponse(jobs: JobPosting[], limit = 6): TrendResponse {
  const skills = getTrendSeries(computeSkillDemand(jobs, { limit }))
  return { skills, snapshotCount: listSnapshotDates().length, hasRealData: skills.length > 0 }
}

export function computeHeatmap(jobs: JobPosting[], limit = 12): HeatmapData {
  const rows = computeSkillDemand(jobs, { limit }).map(({ skillName }) => ({
    skillName,
    counts: {} as Partial<Record<Industry, number>>,
  }))
  const bySkill = new Map(rows.map(row => [row.skillName, row.counts]))

  for (const job of jobs) {
    for (const { name } of job.extractedSkills ?? []) {
      const counts = bySkill.get(name)
      if (counts) counts[job.industry] = (counts[job.industry] ?? 0) + 1
    }
  }
  return { industries: [...NAMED_INDUSTRIES, 'other'], rows }
}

export function computeIndustryStats(jobs: JobPosting[]): IndustryStat[] {
  const stats = new Map<Industry, { count: number; skills: Map<string, number> }>()
  for (const job of jobs) {
    const entry = stats.get(job.industry) ?? { count: 0, skills: new Map<string, number>() }
    entry.count++
    for (const { name } of job.extractedSkills ?? []) increment(entry.skills, name)
    stats.set(job.industry, entry)
  }

  return Array.from(stats)
    .map(([industry, { count, skills }]) => ({
      industry,
      displayName: INDUSTRY_LABELS[industry],
      postingCount: count,
      percentageOfTotal: percentage(count, jobs.length),
      topSkills: topKeys(skills, 5),
    }))
    .sort((a, b) => b.postingCount - a.postingCount)
}
