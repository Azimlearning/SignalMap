// All shared types for SignalMap — the authoritative source.
// All agents import from here. No duplicate type definitions elsewhere.

export interface JobPosting {
  id: string
  title: string
  company: string
  industry: Industry
  city: City
  salaryMin?: number
  salaryMax?: number
  seniority: 'junior' | 'mid' | 'senior' | 'lead'
  rawDescription: string
  extractedSkills?: ExtractedSkill[]
  skillsFrom?: 'ai'            // skills read by AI because the source listed none
  postedAt: string // ISO date
  source: 'seed' | 'jobstreet' | 'myfuturejobs' | 'jsearch' | 'wobb'
}

export interface ExtractedSkill {
  name: string           // normalized: "React.js"
  category: SkillCategory
  confidence: number     // 0-1, model confidence in the extraction
  frequency: number      // how often mentioned in this JD
}

export interface SkillDemand {
  skillName: string
  postingCount: number
  percentageOfTotal: number
  industries: Industry[]
  cities: City[]
  avgSalaryMin?: number
  avgSalaryMax?: number
  trend: Trend
  trendPercentage?: number     // change in share of skill mentions; absent when too few postings
}

export type Trend = 'rising' | 'stable' | 'falling'

export type Seniority = JobPosting['seniority']

export interface IndustryStat {
  industry: Industry
  displayName: string
  postingCount: number
  percentageOfTotal: number
  topSkills: string[]
}

export interface CareerLevel {
  seniority: Seniority
  label: string
  jobCount: number
  topTitles: string[]
  topSkills: string[]
  avgSalaryMin?: number
  avgSalaryMax?: number
}

export interface CareerPath {
  industry: Industry
  displayName: string
  totalJobs: number
  levels: CareerLevel[]
}

export interface SkillTrendSeries {
  skillName: string
  trend: Trend
  trendPercentage?: number
  series: Array<{ date: string; count: number; share: number }>
}

export interface TrendResponse {
  skills: SkillTrendSeries[]
  snapshotCount: number
  hasRealData: boolean
}

export interface HeatmapData {
  industries: Industry[]
  rows: Array<{ skillName: string; counts: Partial<Record<Industry, number>> }>
}

export interface PipelineStatus {
  seedJobs: number
  scrapedJobs: number
  totalJobs: number
  uniqueSkills: number
  snapshotDates: string[]
  latestSnapshot: string | null
  dataFreshness: 'seed-only' | 'live'
}

export interface CandidateAnalysis {
  inputSkills: string[]
  matchScore: number           // 0-100
  matchedSkills: string[]
  missingHighDemandSkills: MissingSkill[]
  recommendedRoles: RecommendedRole[]
  marketPositioning: string    // narrative summary, written by AI or built from the data
  narrativeSource: 'ai' | 'data'
  closestPostings: number      // how many similar postings the score is based on
  unrecognisedSkills: string[] // inputs that no posting mentions
}

export interface MissingSkill {
  name: string
  demandRank: number           // rank in current market demand
  estimatedLearningWeeks: number
  resourceSuggestion: string
}

export interface RecommendedRole {
  title: string
  matchPercentage: number
  industry: Industry
  salaryRange: string
  topRequiredSkills: string[]
}

export type Industry =
  | 'technology'
  | 'finance'
  | 'healthcare'
  | 'engineering'
  | 'education'
  | 'retail'
  | 'manufacturing'
  | 'hospitality'
  | 'marketing'
  | 'creative'
  | 'business'
  | 'other'

export type City =
  | 'kuala-lumpur'
  | 'selangor'
  | 'penang'
  | 'johor'
  | 'remote'
  | 'other'

export type SkillCategory =
  | 'programming-language'
  | 'framework-library'
  | 'cloud-devops'
  | 'data-analytics'
  | 'design'
  | 'management'
  | 'soft-skill'
  | 'domain-knowledge'
  | 'certification'
  | 'tool'

export interface DashboardFilters {
  industry: Industry | 'all'
  city: City | 'all'
  seniority: Seniority | 'all'
}

export interface ApiResponse<T> {
  data: T
  success: boolean
  error?: string
  timestamp: string
}
