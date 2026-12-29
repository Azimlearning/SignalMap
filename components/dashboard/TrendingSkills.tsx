import { Panel } from '@/components/ui/panel'
import { TrendLabel } from '@/components/ui/trend-label'
import type { SkillDemand } from '@/lib/types'
import { formatDate } from '@/lib/utils'

export function TrendingSkills({ skills, since }: { skills: SkillDemand[]; since: string | null }) {
  return (
    <Panel
      tour="trending"
      title="Trending skills"
      description={since ? `Biggest gains in share of all skills mentioned since ${formatDate(since)}` : undefined}
    >
      {skills.length === 0 ? (
        <p className="text-sm text-gray-500">No skill gained more than 5% in this period.</p>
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
