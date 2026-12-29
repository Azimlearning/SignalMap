import { limitParam, respond } from '@/lib/api/respond'
import { getTrendingSkills } from '@/lib/pipeline/aggregator'
import { getJobs } from '@/lib/pipeline/dataset'

export function GET(request: Request): Promise<Response> {
  return respond(() =>
    getTrendingSkills(getJobs(), limitParam(new URL(request.url).searchParams, 5, 20)))
}
