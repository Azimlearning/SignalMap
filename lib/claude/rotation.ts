interface RunLimits {
  modelTimeoutMs: number
  totalTimeoutMs: number
}

const MODEL_REST_MS = 60_000        // after a rate limit, error, timeout or unusable answer
const ACCOUNT_REST_MS = 10 * 60_000 // after a rejected key or a used-up day: every model would fail the same way
const MIN_ATTEMPT_MS = 1_000

// OpenRouter allows a set number of free requests a day per account, whichever model is asked
function isAccountProblem(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status
  return status === 401 || (status === 429 && error instanceof Error && error.message.includes('per-day'))
}

// Shares calls across the models. Each call starts one model further along the list, a model that
// fails rests for a minute, and the next one takes over within the same call.
export function createRotation(models: readonly string[], now: () => number = Date.now) {
  const restingUntil = new Map<string, number>()
  let accountRestsUntil = 0
  let start = 0

  function nextOrder(): string[] {
    const order = models.map((_, i) => models[(start + i) % models.length])
    start = (start + 1) % models.length
    return order.filter(model => now() >= (restingUntil.get(model) ?? 0))
  }

  return {
    isAvailable: () => now() >= accountRestsUntil && models.some(m => now() >= (restingUntil.get(m) ?? 0)),

    async run<T>(
      ask: (model: string, timeoutMs: number) => Promise<T>,
      { modelTimeoutMs, totalTimeoutMs }: RunLimits,
    ): Promise<T> {
      const deadline = now() + totalTimeoutMs
      const failures: string[] = []
      for (const model of nextOrder()) {
        const timeLeft = deadline - now()
        if (timeLeft < MIN_ATTEMPT_MS) break
        try {
          return await ask(model, Math.min(modelTimeoutMs, timeLeft))
        } catch (error) {
          failures.push(`${model}: ${error instanceof Error ? error.message : String(error)}`)
          if (isAccountProblem(error)) {
            accountRestsUntil = now() + ACCOUNT_REST_MS
            break
          }
          restingUntil.set(model, now() + MODEL_REST_MS)
        }
      }
      throw new Error(`No free model answered. ${failures.join(' | ') || 'All are resting.'}`)
    },
  }
}
