import { Panel } from '@/components/ui/panel'
import { TrendLabel } from '@/components/ui/trend-label'
import type { SkillDemand } from '@/lib/types'

export function TrendingSkills({ skills }: { skills: SkillDemand[] }) {
  return (
    <Panel
      title="Trending skills"
      description="Biggest 30-day gains in share of all skills mentioned"
    >
      {skills.length === 0 ? (
        <p className="text-sm text-gray-500">No skill gained more than 5% in the last 30 days of data.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {skills.map(skill => (
            <li key={skill.skillName} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate font-medium text-gray-800">{skill.skillName}</span>
                <span className="shrink-0 text-xs text-gray-500">{skill.postingCount} postings</span>
              </span>
              <TrendLabel trend={skill.trend} value={skill.trendPercentage} className="text-sm" />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
