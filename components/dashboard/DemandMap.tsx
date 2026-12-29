'use client'
import { SkillsBarChart } from '@/components/charts/SkillsBarChart'
import { Button } from '@/components/ui/button'
import { ErrorNotice } from '@/components/ui/error-notice'
import { Panel } from '@/components/ui/panel'
import { TREND_COLORS } from '@/lib/labels'
import type { SkillDemand, Trend } from '@/lib/types'
import { cn, formatDate } from '@/lib/utils'
import { countActiveFilters, useDashboardStore } from '@/store/dashboardStore'

const LEGEND: Array<{ trend: Trend; label: string }> = [
  { trend: 'rising', label: 'Rising' },
  { trend: 'stable', label: 'Stable' },
  { trend: 'falling', label: 'Falling' },
]

export function DemandMap({ initialSkills, trendSince }: { initialSkills: SkillDemand[]; trendSince: string | null }) {
  const filtered = useDashboardStore(s => s.skills)
  const isLoading = useDashboardStore(s => s.isLoading)
  const error = useDashboardStore(s => s.error)
  const refresh = useDashboardStore(s => s.refresh)
  const resetFilters = useDashboardStore(s => s.resetFilters)
  const activeFilters = useDashboardStore(s => countActiveFilters(s.filters))
  const skills = filtered ?? initialSkills

  return (
    <Panel
      tour="demand"
      title="Skills demand"
      description={
        <>
          Top {skills.length || 20} skills by number of postings
          {activeFilters > 0 && ` · ${activeFilters} filter${activeFilters > 1 ? 's' : ''} active`}
          .{trendSince && ` Colour shows the trend across Malaysia since ${formatDate(trendSince)}.`}
        </>
      }
      action={
        <ul data-tour="demand-legend" className="flex gap-3 text-xs text-gray-600" aria-label="Bar colours">
          {LEGEND.map(({ trend, label }) => (
            <li key={trend} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: TREND_COLORS[trend] }} aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      }
    >
      {error ? (
        <ErrorNotice message={error} onRetry={refresh} />
      ) : skills.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-sm text-gray-600">No postings match these filters.</p>
          <Button type="button" variant="outline" onClick={resetFilters}>Reset filters</Button>
        </div>
      ) : (
        <div aria-busy={isLoading} className={cn('transition-opacity', isLoading && 'opacity-50')}>
          <SkillsBarChart data={skills} />
        </div>
      )}
    </Panel>
  )
}
