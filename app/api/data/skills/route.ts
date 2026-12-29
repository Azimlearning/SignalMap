import { enumParam, limitParam, respond } from '@/lib/api/respond'
import { CITIES, INDUSTRIES, SENIORITIES } from '@/lib/labels'
import { getSkillDemand } from '@/lib/pipeline/aggregator'
import { getJobs } from '@/lib/pipeline/dataset'

export function GET(request: Request): Promise<Response> {
  return respond(() => {
    const params = new URL(request.url).searchParams
    return getSkillDemand(getJobs(), {
      industry: enumParam(params, 'industry', INDUSTRIES),
      city: enumParam(params, 'city', CITIES),
      seniority: enumParam(params, 'seniority', SENIORITIES),
      limit: limitParam(params, 20, 100),
      sort: params.get('sort') === 'alpha' ? 'alpha' : 'demand',
    })
  })
}
