import { respond } from '@/lib/api/respond'
import { computeIndustryStats } from '@/lib/pipeline/aggregator'
import { getJobs } from '@/lib/pipeline/dataset'

export function GET(): Promise<Response> {
  return respond(() => computeIndustryStats(getJobs()))
}
