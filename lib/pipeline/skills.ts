import type { JobPosting } from '@/lib/types'
import rawTaxonomy from '@/lib/data/skills-taxonomy.json'

const taxonomy = rawTaxonomy as Record<string, string>

// One key per skill, whatever the source called it: "Microsoft Excel", "excel" and "Excel" → "excel".
// Jobs, history snapshots and user input all go through here so they can be compared.
export function skillKey(name: string): string {
  return canonicalName(name).toLowerCase()
}

// "Python (Programming Language)" → "Python", "communication" → "Communication"
function canonicalName(name: string): string {
  const plain = name.replace(/\s*\((programming language|software|language)\)\s*$/i, '').replace(/\s+/g, ' ').trim()
  const known = taxonomy[plain.toLowerCase()]
  if (known) return known
  return plain === plain.toLowerCase() ? plain.charAt(0).toUpperCase() + plain.slice(1) : plain
}

// key → display name: the most common spelling in the data.
export function buildSkillNames(jobs: JobPosting[]): Map<string, string> {
  const spellings = new Map<string, Map<string, number>>()
  for (const job of jobs) {
    for (const { name } of job.extractedSkills ?? []) {
      const display = canonicalName(name)
      const key = display.toLowerCase()
      const counts = spellings.get(key) ?? new Map<string, number>()
      counts.set(display, (counts.get(display) ?? 0) + 1)
      spellings.set(key, counts)
    }
  }

  const names = new Map<string, string>()
  for (const [key, counts] of spellings) {
    names.set(key, Array.from(counts).sort((a, b) => b[1] - a[1])[0][0])
  }
  return names
}
