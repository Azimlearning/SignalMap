import OpenAI from 'openai'
import { config } from '@/lib/config'
import { createRotation } from './rotation'

// OpenRouter speaks the OpenAI API, so the OpenAI SDK works with its base URL.
// No SDK retries: the rotation below moves to another model instead.
export const claudeClient = new OpenAI({
  apiKey: config.openrouterApiKey || 'not-configured',
  baseURL: 'https://openrouter.ai/api/v1',
  maxRetries: 0,
  defaultHeaders: {
    'HTTP-Referer': config.appUrl,
    'X-Title': 'SignalMap - Malaysian Talent Intelligence',
  },
})

// Free models only, so the app needs an OpenRouter key but no credits. Free models get busy or
// disappear without notice: https://openrouter.ai/models?max_price=0 lists the current ones.
export const FREE_MODELS = [
  'nvidia/nemotron-3.5-super-vl:free',
  'particle-ai/particle-1:free',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
  'nvidia/nemotron-3.5-lightning:free',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
]

const rotation = createRotation(FREE_MODELS)

export function isAiAvailable(): boolean {
  return config.openrouterApiKey !== '' && rotation.isAvailable()
}

export interface JsonRequest<T> {
  prompt: string
  maxTokens: number
  parse: (reply: unknown) => T   // throws when the reply is not usable
  modelTimeoutMs: number         // move to the next model after this long
  totalTimeoutMs: number         // give up after this long
}

// Asks the free models in turn until one gives a usable JSON answer.
export function askForJson<T>({ prompt, maxTokens, parse, modelTimeoutMs, totalTimeoutMs }: JsonRequest<T>): Promise<T> {
  return rotation.run(async (model, timeoutMs) => {
    const completion = await claudeClient.chat.completions.create({
      model,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      // OpenRouter option: skip hidden reasoning, which is slow and uses up max_tokens
      ...{ reasoning: { enabled: false } },
    }, { timeout: timeoutMs })
    return parse(parseJsonReply(completion.choices?.[0]?.message?.content))
  }, { modelTimeoutMs, totalTimeoutMs })
}

export function parseJsonReply(text: string | null | undefined): unknown {
  // Some models wrap JSON in markdown fences even in JSON mode
  const json = text?.match(/\{[\s\S]*\}/)?.[0]
  if (!json) throw new Error('No JSON in AI response')
  return JSON.parse(json)
}
