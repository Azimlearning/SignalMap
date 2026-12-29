import { respond } from '@/lib/api/respond'
import { computeCareerPaths } from '@/lib/pipeline/career-paths'
import { getJobs } from '@/lib/pipeline/dataset'

export function GET(): Promise<Response> {
  return respond(() => computeCareerPaths(getJobs()))
}
