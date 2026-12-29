import { respond } from '@/lib/api/respond'
import { getPipelineStatus } from '@/lib/pipeline/dataset'

// Reports what data the site is serving. It does not fetch anything: new data arrives when the
// manual GitHub Actions workflow commits it, which triggers a Vercel deploy.
export function GET(): Promise<Response> {
  return respond(getPipelineStatus)
}
