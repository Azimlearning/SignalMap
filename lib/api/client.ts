import type { ApiResponse } from '@/lib/types'

// The one way the browser calls /api. Always throws an Error with a message fit to show.
export async function fetchApi<T>(path: string, init: RequestInit = {}, timeoutMs = 20_000): Promise<T> {
  const timeout = AbortSignal.timeout(timeoutMs)
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout

  let response: Response
  try {
    response = await fetch(path, { ...init, signal })
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new Error(timeout.aborted
      ? 'This is taking too long. Please try again.'
      : 'Could not reach the server. Check your connection and try again.')
  }

  const body = (await response.json().catch(() => null)) as ApiResponse<T | null> | null
  if (!body?.success || body.data === null) {
    throw new Error(body?.error ?? 'Something went wrong. Please try again.')
  }
  return body.data
}
