import { Panel } from '@/components/ui/panel'
import { INDUSTRY_LABELS } from '@/lib/labels'
import type { HeatmapData, Industry } from '@/lib/types'

const SHORT_LABELS: Partial<Record<Industry, string>> = {
  technology: 'Tech',
  healthcare: 'Health',
  engineering: 'Eng.',
  education: 'Edu.',
  manufacturing: 'Mfg.',
  hospitality: 'Hosp.',
  marketing: 'Sales',
  creative: 'Creative',
  business: 'Business',
}

// Light to dark, each with a text colour that stays readable on it
const SCALE = [
  { background: '#eef2ff', color: '#1e293b' },
  { background: '#c7d2fe', color: '#1e293b' },
  { background: '#818cf8', color: '#0f172a' },
  { background: '#3730a3', color: '#ffffff' },
]

function cellStyle(count: number, columnMax: number) {
  if (count === 0) return { background: '#f8fafc', color: '#64748b' }
  return SCALE[Math.min(3, Math.floor((count / columnMax) * 4))]
}

export function DemandHeatmap({ data }: { data: HeatmapData }) {
  const columnMax = new Map(
    data.industries.map(i => [i, Math.max(...data.rows.map(row => row.counts[i] ?? 0), 1)]),
  )

  return (
    <Panel tour="heatmap" title="Skills by industry" description="Number of postings. Colour compares skills within each industry.">
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Skills by industry table">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 bg-card py-1.5 pr-3 text-left font-medium text-gray-500">Skill</th>
              {data.industries.map(i => (
                <th key={i} scope="col" className="px-0.5 py-1.5 text-center font-medium text-gray-600">
                  <abbr title={i === 'other' ? 'Postings that do not name a field' : INDUSTRY_LABELS[i]} className="no-underline">
                    {SHORT_LABELS[i] ?? INDUSTRY_LABELS[i]}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map(({ skillName, counts }) => (
              <tr key={skillName}>
                <th scope="row" className="sticky left-0 whitespace-nowrap bg-card py-0.5 pr-3 text-left font-medium text-gray-700">
                  {skillName}
                </th>
                {data.industries.map(i => {
                  const count = counts[i] ?? 0
                  return (
                    <td key={i} className="px-0.5 py-0.5">
                      <div
                        className="flex h-7 min-w-10 items-center justify-center rounded font-semibold tabular-nums"
                        style={cellStyle(count, columnMax.get(i) ?? 1)}
                      >
                        {count}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
        <span>Low</span>
        {SCALE.map(({ background }) => (
          <span key={background} className="h-3 w-5 rounded-sm" style={{ background }} aria-hidden />
        ))}
        <span>High</span>
      </div>
    </Panel>
  )
}
