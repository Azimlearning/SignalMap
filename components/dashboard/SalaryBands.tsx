'use client'
import { Panel } from '@/components/ui/panel'
import type { SkillDemand } from '@/lib/types'
import { cn, formatSalary } from '@/lib/utils'
import { useDashboardStore } from '@/store/dashboardStore'

export function SalaryBands({ initialSkills }: { initialSkills: SkillDemand[] }) {
  const filtered = useDashboardStore(s => s.skills)
  const isLoading = useDashboardStore(s => s.isLoading)
  const withSalary = (filtered ?? initialSkills)
    .filter(s => s.avgSalaryMin != null || s.avgSalaryMax != null)
    .slice(0, 8)

  return (
    <Panel tour="salary" title="Salary by skill" description="Average monthly range in postings that show pay, internships included">
      {withSalary.length === 0 ? (
        <p className="text-sm text-gray-500">No postings with these filters show a salary.</p>
      ) : (
        <ul
          aria-busy={isLoading}
          className={cn('divide-y divide-gray-100 transition-opacity', isLoading && 'opacity-50')}
        >
          {withSalary.map(skill => (
            <li key={skill.skillName} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="truncate font-medium text-gray-800">{skill.skillName}</span>
              <span className="shrink-0 font-semibold tabular-nums text-teal-700">
                {formatSalary(skill.avgSalaryMin, skill.avgSalaryMax)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
