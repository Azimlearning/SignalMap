'use client'
import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export const MAX_SKILLS = 30

const SUGGESTIONS = ['Excel', 'Python', 'SQL', 'Accounting', 'Digital Marketing', 'AutoCAD', 'Customer Service']

// Adds one or more comma-separated skills, skipping blanks and repeats.
export function mergeSkills(current: string[], text: string): string[] {
  const result = [...current]
  for (const part of text.split(/[,;\n]/)) {
    const skill = part.replace(/\s+/g, ' ').trim()
    if (skill && !result.some(s => s.toLowerCase() === skill.toLowerCase())) result.push(skill)
  }
  return result.slice(0, MAX_SKILLS)
}

interface SkillInputProps {
  skills: string[]
  draft: string
  onSkillsChange: (skills: string[]) => void
  onDraftChange: (draft: string) => void
  disabled?: boolean
}

export function SkillInput({ skills, draft, onSkillsChange, onDraftChange, disabled = false }: SkillInputProps) {
  const [announcement, setAnnouncement] = useState('')
  const isFull = skills.length >= MAX_SKILLS
  const suggestions = SUGGESTIONS.filter(s => !skills.some(k => k.toLowerCase() === s.toLowerCase()))

  function add(text: string) {
    onSkillsChange(mergeSkills(skills, text))
    onDraftChange('')
    if (text.trim()) setAnnouncement(`${text.trim()} added`)
  }

  function remove(skill: string) {
    onSkillsChange(skills.filter(s => s !== skill))
    setAnnouncement(`${skill} removed`)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && draft.trim()) {
      e.preventDefault()
      add(draft)
    }
    if (e.key === 'Backspace' && !draft && skills.length > 0) remove(skills[skills.length - 1])
  }

  return (
    <div data-tour="fit-input" className="space-y-3">
      <label htmlFor="skill-input" className="text-sm font-medium text-gray-800">Your skills</label>
      <div className="mt-1.5 flex gap-2">
        <Input
          id="skill-input"
          value={draft}
          onChange={e => (/[,;\n]/.test(e.target.value) ? add(e.target.value) : onDraftChange(e.target.value))}
          onKeyDown={handleKeyDown}
          placeholder="Type a skill, then press Enter"
          autoComplete="off"
          maxLength={400}
          disabled={disabled || isFull}
          aria-describedby="skill-hint"
          className="h-11 flex-1 sm:h-10"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => add(draft)}
          disabled={disabled || isFull || !draft.trim()}
          className="h-11 px-4 sm:h-10"
        >
          Add
        </Button>
      </div>

      {skills.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Skills added">
          {skills.map(skill => (
            <li key={skill}>
              <Badge variant="secondary" className="h-8 max-w-60 gap-1 pl-3 pr-1 text-sm">
                <span className="truncate">{skill}</span>
                <button
                  type="button"
                  onClick={() => remove(skill)}
                  disabled={disabled}
                  className="flex size-6 shrink-0 items-center justify-center rounded-full outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
                  aria-label={`Remove ${skill}`}
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}

      {skills.length < 3 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-500">Quick add</span>
          {suggestions.map(skill => (
            <button
              key={skill}
              type="button"
              onClick={() => add(skill)}
              disabled={disabled}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700 outline-none transition-colors hover:border-brand-primary/50 hover:text-brand-primary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <Plus className="size-3" aria-hidden />
              {skill}
            </button>
          ))}
        </div>
      )}

      <p id="skill-hint" className="text-xs text-gray-500">
        {isFull
          ? `That is the maximum of ${MAX_SKILLS} skills.`
          : 'Three or more skills give the best result. You can paste a comma-separated list.'}
      </p>
      <p className="sr-only" role="status">{announcement}</p>
    </div>
  )
}
