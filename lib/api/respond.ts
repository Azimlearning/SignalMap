import type { ApiResponse } from '@/lib/types'

// The dataset only changes with a deploy, and Vercel clears its CDN cache on each deploy.
const DATA_CACHE = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800'

export class BadRequestError extends Error {}

function send<T>(body: Omit<ApiResponse<T>, 'timestamp'>, init: ResponseInit): Response {
  return Response.json({ ...body, timestamp: new Date().toISOString() } satisfies ApiResponse<T>, init)
}

// Wraps a route: { success, data } on success, 400 for bad input, and a plain 500 otherwise.
// Internal error text goes to the server log, not to the visitor.
export async function respond<T>(
  handler: () => T | Promise<T>,
  { cache = true }: { cache?: boolean } = {},
): Promise<Response> {
  try {
    const data = await handler()
    return send({ data, success: true }, { headers: { 'Cache-Control': cache ? DATA_CACHE : 'no-store' } })
  } catch (error) {
    const isBadRequest = error instanceof BadRequestError
    if (!isBadRequest) console.error('[api]', error)
    return send(
      {
        data: null,
        success: false,
        error: isBadRequest ? error.message : 'Something went wrong on our side. Please try again.',
      },
      { status: isBadRequest ? 400 : 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export function enumParam<T extends string>(params: URLSearchParams, name: string, allowed: readonly T[]): T | 'all' {
  const value = params.get(name)
  if (!value || value === 'all') return 'all'
  if (!(allowed as readonly string[]).includes(value)) {
    throw new BadRequestError(`Unknown ${name} "${value.slice(0, 40)}". Use one of: all, ${allowed.join(', ')}.`)
  }
  return value as T
}

export function limitParam(params: URLSearchParams, fallback: number, max: number): number {
  const value = Number.parseInt(params.get('limit') ?? '', 10)
  return Number.isNaN(value) ? fallback : Math.min(max, Math.max(1, value))
}
