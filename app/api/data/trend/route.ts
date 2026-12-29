import { limitParam, respond } from '@/lib/api/respond'
import { getTrendResponse } from '@/lib/pipeline/aggregator'
import { getJobs } from '@/lib/pipeline/dataset'

export function GET(request: Request): Promise<Response> {
  return respond(() =>
    getTrendResponse(getJobs(), limitParam(new URL(request.url).searchParams, 6, 10)))
}
