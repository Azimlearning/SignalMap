'use client'
import { useState } from 'react'
import {
  ArrowUpRight, Briefcase, Cog, ConciergeBell, Factory, GraduationCap, HeartPulse, Landmark, Laptop, Layers,
  Megaphone, Palette, ShoppingBag,
} from 'lucide-react'
import { Panel } from '@/components/ui/panel'
import type { CareerLevel, CareerPath, Industry } from '@/lib/types'
import { cn, formatSalary, jobSearchUrl } from '@/lib/utils'

const ICONS: Record<Industry, typeof Cog> = {
  technology: Laptop,
  finance: Landmark,
  healthcare: HeartPulse,
  engineering: Cog,
  education: GraduationCap,
  retail: ShoppingBag,
  manufacturing: Factory,
  hospitality: ConciergeBell,
  marketing: Megaphone,
  creative: Palette,
  business: Briefcase,
  other: Layers,
}

const LEVEL_STYLE: Record<CareerLevel['seniority'], string> = {
  junior: 'bg-blue-50 border-blue-200 text-blue-900',
  mid: 'bg-indigo-50 border-indigo-200 text-indigo-900',
  senior: 'bg-violet-50 border-violet-200 text-violet-900',
  lead: 'bg-purple-50 border-purple-200 text-purple-900',
}

const SMALL_SAMPLE = 10

function LevelStep({ level, step, isLast }: { level: CareerLevel; step: number; isLast: boolean }) {
  return (
    <li className="flex gap-3">
      <div className="flex flex-col items-center" aria-hidden>
        <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold', LEVEL_STYLE[level.seniority])}>
          {step}
        </div>
        {!isLast && <div className="mt-1 w-0.5 flex-1 bg-gray-200" />}
      </div>

      <div className={cn('mb-4 min-w-0 flex-1 rounded-lg border p-3.5', LEVEL_STYLE[level.seniority])}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-sm font-semibold">{level.label}</h3>
          <span className="text-xs">
            {level.jobCount} posting{level.jobCount === 1 ? '' : 's'}
            {level.jobCount < SMALL_SAMPLE && ', small sample'}
          </span>
        </div>
        <p className="text-sm font-medium tabular-nums">
          {formatSalary(roundPay(level.avgSalaryMin), roundPay(level.avgSalaryMax))}
        </p>
        {level.topTitles.length > 0 && (
          <p className="mt-1.5 text-xs">{level.topTitles.slice(0, 2).join(', ')}</p>
        )}
        {level.topSkills.length > 0 && (
          <ul className="mt-2.5 flex flex-wrap gap-1" aria-label={`${level.label} skills`}>
            {level.topSkills.map(skill => (
              <li key={skill} className="rounded-full border border-current/20 bg-white/70 px-2 py-0.5 text-xs font-medium">
                {skill}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

function roundPay(value?: number): number | undefined {
  return value == null ? undefined : Math.round(value / 100) * 100
}

function PathCard({ path }: { path: CareerPath }) {
  const Icon = ICONS[path.industry]
  // Link to the role most postings are about, not the top of the ladder
  const biggest = [...path.levels].sort((a, b) => b.jobCount - a.jobCount)[0]
  // "Teacher/Assistant Teacher" finds nothing as a search, so its first half is used
  const searchTitle = biggest?.topTitles[0]?.replace(/([a-z]{4,})\/.*/i, '$1')

  return (
    <Panel
      tour="career-card"
      title={path.displayName}
      description={`${path.totalJobs.toLocaleString('en-MY')} postings`}
      action={<Icon className="size-5 text-brand-primary" aria-hidden />}
    >
      <ol>
        {path.levels.map((level, i) => (
          <LevelStep key={level.seniority} level={level} step={i + 1} isLast={i === path.levels.length - 1} />
        ))}
      </ol>
      {searchTitle && (
        <a
          href={jobSearchUrl(searchTitle)}
          data-tour="career-search"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-brand-primary/20 bg-brand-primary/5 px-3 py-2 text-xs font-medium text-brand-primary outline-none transition-colors hover:border-brand-primary/40 hover:bg-brand-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Search {searchTitle} jobs on Graduan</span>
          <ArrowUpRight className="size-4 shrink-0" aria-hidden />
        </a>
      )}
    </Panel>
  )
}

export function CareerPathExplorer({ paths }: { paths: CareerPath[] }) {
  const [active, setActive] = useState<Industry | 'all'>('all')
  const shown = active === 'all' ? paths : paths.filter(path => path.industry === active)
  const options: Array<{ value: Industry | 'all'; label: string }> = [
    { value: 'all', label: 'All industries' },
    ...paths.map(path => ({ value: path.industry, label: path.displayName })),
  ]

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Show industry">
        {options.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={active === value}
            data-tour={`career-${value}`}
            onClick={() => setActive(value)}
            className={cn(
              'h-10 rounded-full border px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:h-9',
              active === value
                ? 'border-brand-primary bg-brand-primary text-white'
                : 'border-gray-300 bg-white text-gray-700 hover:border-brand-primary/40',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {/* Columns, not a grid: cards differ in height and would leave holes in the rows */}
      <div className={active === 'all' ? 'gap-5 md:columns-2 xl:columns-3' : 'max-w-2xl'}>
        {shown.map(path => (
          <div key={path.industry} className="mb-5 break-inside-avoid">
            <PathCard path={path} />
          </div>
        ))}
      </div>
    </>
  )
}
