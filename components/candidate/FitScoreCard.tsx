import type { ReactNode } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { INDUSTRY_LABELS } from '@/lib/labels'
import type { CandidateAnalysis } from '@/lib/types'
import { cn, jobSearchUrl } from '@/lib/utils'

function ScoreCircle({ score }: { score: number }) {
  const radius = 48
  const circumference = 2 * Math.PI * radius
  const [color, label] =
    score >= 60 ? ['#15803d', 'Strong fit'] : score >= 35 ? ['#b45309', 'Partial fit'] : ['#b91c1c', 'Early fit']

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <div
        className="relative flex size-32 items-center justify-center"
        role="img"
        aria-label={`Fit score ${score} out of 100: ${label}`}
      >
        <svg viewBox="0 0 128 128" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="64" cy="64" r={radius} fill="none" className="stroke-muted" strokeWidth="10" />
          {score > 0 && (
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - score / 100)}
              strokeLinecap="round"
            />
          )}
        </svg>
        <div className="relative flex flex-col items-center leading-none" aria-hidden>
          <span className="text-3xl font-bold tabular-nums" style={{ color }}>{score}</span>
          <span className="mt-1 text-xs text-gray-500">out of 100</span>
        </div>
      </div>
      <span className="text-sm font-semibold" style={{ color }} aria-hidden>{label}</span>
    </div>
  )
}

function Section({ title, tour, children }: { title: string; tour?: string; children: ReactNode }) {
  return (
    <section data-tour={tour} className="rounded-lg border border-gray-200 p-4">
      <h3 className="mb-3 text-sm font-semibold text-gray-900">{title}</h3>
      {children}
    </section>
  )
}

interface FitScoreCardProps {
  analysis: CandidateAnalysis
  isStale: boolean
  isWriting: boolean  // the AI summary is on its way
}

export function FitScoreCard({ analysis, isStale, isWriting }: FitScoreCardProps) {
  const { matchedSkills, missingHighDemandSkills, recommendedRoles, unrecognisedSkills, closestPostings } = analysis

  return (
    <div className={cn('space-y-4 transition-opacity', isStale && 'opacity-60')}>
      <div data-tour="fit-score" className="flex flex-col items-center gap-5 sm:flex-row">
        {closestPostings > 0 && <ScoreCircle score={analysis.matchScore} />}
        <div className="flex-1">
          <h3 className="mb-1 text-sm font-semibold text-gray-900">Where you stand</h3>
          <p className="text-sm leading-relaxed text-gray-700">{analysis.marketPositioning}</p>
          <p className="mt-2 text-xs text-gray-500">
            {closestPostings > 0 && `Based on the ${closestPostings} postings most like your profile. `}
            {isWriting && 'AI is writing a personal summary.'}
            {analysis.narrativeSource === 'ai' && 'Summary and learning tips written by AI.'}
          </p>
          {unrecognisedSkills.length > 0 && (
            <p className="mt-1 text-xs text-gray-500">
              Not found in any posting: {unrecognisedSkills.join(', ')}
            </p>
          )}
        </div>
      </div>

      {closestPostings > 0 && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <Section title={`Skills employers ask for that you have (${matchedSkills.length})`}>
              <ul className="flex flex-wrap gap-1.5">
                {matchedSkills.map(skill => (
                  <li key={skill}>
                    <Badge variant="outline" className="h-6 border-green-600/40 text-green-800">
                      <Check aria-hidden />
                      {skill}
                    </Badge>
                  </li>
                ))}
              </ul>
            </Section>

            {recommendedRoles.length > 0 && (
              <Section title="Closest roles" tour="fit-roles">
                <ul className="space-y-2">
                  {recommendedRoles.map(role => (
                    <li key={role.title}>
                      <a
                        href={jobSearchUrl(role.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between gap-3 rounded-md border border-gray-200 px-3 py-2.5 outline-none transition-colors hover:border-brand-primary/40 hover:bg-brand-primary/5 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-gray-900">{role.title}</span>
                          <span className="block text-xs text-gray-500">
                            {role.industry !== 'other' && `${INDUSTRY_LABELS[role.industry]} · `}
                            {role.salaryRange} · {role.matchPercentage}% match
                          </span>
                        </span>
                        <ArrowUpRight className="size-4 shrink-0 text-teal-700" aria-hidden />
                        <span className="sr-only">Search on Graduan, opens in a new tab</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-gray-500">Opens a job search on Graduan by Talentbank.</p>
              </Section>
            )}
          </div>

          {missingHighDemandSkills.length > 0 && (
            <Section title="What to learn next" tour="fit-gaps">
              <ol className="space-y-3">
                {missingHighDemandSkills.map((skill, i) => (
                  <li key={skill.name} className="flex gap-3">
                    <span
                      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-xs font-semibold text-brand-primary"
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-medium text-gray-900">{skill.name}</span>
                        <span className="shrink-0 text-xs text-gray-500">about {skill.estimatedLearningWeeks} weeks</span>
                      </div>
                      <p className="text-xs text-gray-600">{skill.resourceSuggestion}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs text-gray-500">Learning times are rough estimates for a working level.</p>
            </Section>
          )}
        </div>
      )}
    </div>
  )
}
