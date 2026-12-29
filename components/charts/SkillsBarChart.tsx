import { TREND_COLORS } from '@/lib/labels'
import type { SkillDemand } from '@/lib/types'

// Plain HTML bars: they render on the server, wrap nothing, and screen readers get a real list.
export function SkillsBarChart({ data }: { data: SkillDemand[] }) {
  const max = Math.max(...data.map(s => s.postingCount), 1)

  return (
    <ol className="space-y-1">
      {data.map(skill => (
        <li
          key={skill.skillName}
          className="grid grid-cols-[9.5rem_1fr_2.75rem] items-center gap-3 rounded-md py-1 text-sm hover:bg-gray-50 sm:grid-cols-[13rem_1fr_6.5rem]"
        >
          <span className="truncate text-gray-800" title={skill.skillName}>{skill.skillName}</span>
          <span className="h-4 rounded-r bg-gray-100" aria-hidden>
            <span
              className="block h-full rounded-r transition-[width] duration-300"
              style={{ width: `${(skill.postingCount / max) * 100}%`, background: TREND_COLORS[skill.trend] }}
            />
          </span>
          <span className="text-right tabular-nums text-gray-900">
            <span className="font-medium">{skill.postingCount.toLocaleString('en-MY')}</span>
            <span className="sr-only"> postings, </span>
            <span className="ml-1.5 hidden text-xs text-gray-500 sm:inline">{skill.percentageOfTotal}%</span>
            <span className="sr-only">demand {skill.trend}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
