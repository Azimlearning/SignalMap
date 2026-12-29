import type { CareerLevel, CareerPath, JobPosting } from '@/lib/types'
import { INDUSTRY_LABELS, NAMED_INDUSTRIES, SENIORITIES, SENIORITY_LABELS } from '@/lib/labels'
import { cleanTitle } from './normalize'
import { average, increment, topKeys } from './stats'

export function computeCareerPaths(jobs: JobPosting[]): CareerPath[] {
  return NAMED_INDUSTRIES.map(industry => {
    const industryJobs = jobs.filter(job => job.industry === industry)
    const levels = SENIORITIES
      .map(seniority => buildLevel(seniority, industryJobs.filter(job => job.seniority === seniority)))
      .filter(level => level.jobCount > 0)
    return { industry, displayName: INDUSTRY_LABELS[industry], totalJobs: industryJobs.length, levels }
  }).filter(path => path.totalJobs > 0)
}

function buildLevel(seniority: CareerLevel['seniority'], jobs: JobPosting[]): CareerLevel {
  const titles = new Map<string, number>()
  const seen = new Set<string>()
  const skills = new Map<string, number>()
  for (const job of jobs) {
    // One vote per employer, so a company that reposts the same role does not set the example
    const title = cleanTitle(job.title)
    const vote = `${job.company.toLowerCase()}|${title.toLowerCase()}`
    if (!seen.has(vote)) increment(titles, title)
    seen.add(vote)
    for (const { name } of job.extractedSkills ?? []) increment(skills, name)
  }
  return {
    seniority,
    label: SENIORITY_LABELS[seniority],
    jobCount: jobs.length,
    topTitles: topKeys(titles, 3),
    topSkills: topKeys(skills, 6),
    avgSalaryMin: average(jobs.map(job => job.salaryMin)),
    avgSalaryMax: average(jobs.map(job => job.salaryMax)),
  }
}
