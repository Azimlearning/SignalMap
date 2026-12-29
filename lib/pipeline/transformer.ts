import type { ExtractedSkill, JobPosting } from '@/lib/types'
import { classifyIndustry, isInternship, isPlausibleMonthlySalary } from './normalize'
import { buildSkillNames, skillKey } from './skills'

const MIN_CONFIDENCE = 0.7

// Raw postings → clean postings: unique ids, one spelling per skill, low-confidence skills
// dropped, and an industry derived from the title and skills.
export function transformJobs(rawJobs: JobPosting[]): JobPosting[] {
  const unique = Array.from(new Map(rawJobs.map(job => [job.id, job])).values())
  const names = buildSkillNames(unique)
  return unique.map(job => transformJob(job, names))
}

function transformJob(job: JobPosting, names: Map<string, string>): JobPosting {
  const best = new Map<string, ExtractedSkill>()
  for (const skill of job.extractedSkills ?? []) {
    if (skill.confidence < MIN_CONFIDENCE) continue
    const key = skillKey(skill.name)
    const existing = best.get(key)
    if (!existing || skill.confidence > existing.confidence) {
      best.set(key, { ...skill, name: names.get(key) ?? skill.name })
    }
  }
  const extractedSkills = Array.from(best.values())

  // Wobb gives no industry, so the scraper guessed one. Seed and JSearch values are curated.
  const industry = job.source === 'wobb'
    ? classifyIndustry(job.title, extractedSkills.map(s => s.name))
    : job.industry

  const salary = isPlausibleMonthlySalary(job.salaryMin, job.salaryMax)
    ? {}
    : { salaryMin: undefined, salaryMax: undefined }

  const seniority = isInternship(job.title) ? 'junior' : job.seniority

  return { ...job, ...salary, industry, seniority, extractedSkills }
}
