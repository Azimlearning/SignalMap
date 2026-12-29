import OpenAI from 'openai'
import { config } from '@/lib/config'

// OpenRouter speaks the OpenAI API, so the OpenAI SDK works with its base URL.
// The short timeout and zero retries keep the analyser quick: it has a data-only answer to show.
export const claudeClient = new OpenAI({
  apiKey: config.openrouterApiKey || 'not-configured',
  baseURL: 'https://openrouter.ai/api/v1',
  timeout: 15_000,
  maxRetries: 0,
  defaultHeaders: {
    'HTTP-Referer': config.appUrl,
    'X-Title': 'SignalMap - Malaysian Talent Intelligence',
  },
})

// A rejected key or an empty balance will not fix itself between two clicks, so after one
// such reply the analyser skips the AI call for a while and answers from data at once.
const ACCOUNT_ERRORS = [401, 402, 403]
const PAUSE_MS = 10 * 60_000
let pausedUntil = 0

export function isAiPaused(now = Date.now()): boolean {
  return now < pausedUntil
}

export function isAiAvailable(): boolean {
  return config.openrouterApiKey !== '' && !isAiPaused()
}

export function noteAiFailure(error: unknown, now = Date.now()): void {
  const status = (error as { status?: unknown } | null)?.status
  if (typeof status === 'number' && ACCOUNT_ERRORS.includes(status)) pausedUntil = now + PAUSE_MS
}

export const AI_MODELS = {
  extraction: 'openai/gpt-4o-mini',
  analysis: 'openai/gpt-4o',
} as const

export function parseJsonReply(text: string | null | undefined): unknown {
  // Some models wrap JSON in markdown fences even in JSON mode
  const json = text?.match(/\{[\s\S]*\}/)?.[0]
  if (!json) throw new Error('No JSON in AI response')
  return JSON.parse(json)
}
