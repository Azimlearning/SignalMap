import type { ExtractedSkill, SkillCategory } from '@/lib/types'
import { AI_MODELS, claudeClient, parseJsonReply } from '@/lib/claude/client'

// Used by scripts/extract-skills.ts to read skills out of raw job descriptions.

const CATEGORIES: SkillCategory[] = [
  'programming-language', 'framework-library', 'cloud-devops', 'data-analytics', 'design',
  'management', 'soft-skill', 'domain-knowledge', 'certification', 'tool',
]

const EXTRACTION_PROMPT = `You are a skill extraction specialist for Malaysian job market analysis.

Extract all skills mentioned in the job description. Return ONLY valid JSON:
{
  "skills": [
    {
      "name": "string (normalized, e.g. 'React.js' not 'reactjs')",
      "category": "${CATEGORIES.join('|')}",
      "confidence": 0.0,
      "frequency": 1
    }
  ]
}

Job description:
`

export async function extractSkillsFromJD(rawDescription: string): Promise<ExtractedSkill[]> {
  const completion = await claudeClient.chat.completions.create({
    model: AI_MODELS.extraction,
    max_tokens: 900,
    messages: [{ role: 'user', content: EXTRACTION_PROMPT + rawDescription }],
    response_format: { type: 'json_object' },
  })
  return parseSkills(parseJsonReply(completion.choices[0]?.message?.content))
}

export function parseSkills(reply: unknown): ExtractedSkill[] {
  const { skills } = (reply ?? {}) as { skills?: unknown }
  if (!Array.isArray(skills)) throw new Error('AI response has no skills list')

  return (skills as unknown[]).flatMap(item => {
    const { name, category, confidence, frequency } = (item ?? {}) as Record<string, unknown>
    if (typeof name !== 'string' || !name.trim()) return []
    if (!CATEGORIES.includes(category as SkillCategory)) return []
    if (typeof confidence !== 'number' || confidence <= 0) return []
    return [{
      name: name.trim(),
      category: category as SkillCategory,
      confidence: Math.min(1, confidence),
      frequency: typeof frequency === 'number' ? Math.max(1, frequency) : 1,
    }]
  })
}
