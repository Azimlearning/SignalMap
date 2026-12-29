'use client'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Panel } from '@/components/ui/panel'
import { TrendLabel } from '@/components/ui/trend-label'
import { TREND_COLORS } from '@/lib/labels'
import type { SkillTrendSeries } from '@/lib/types'
import { formatDate } from '@/lib/utils'

function Sparkline({ skillName, trend, trendPercentage, series }: SkillTrendSeries) {
  return (
    <li>
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-sm font-medium text-gray-800">{skillName}</span>
        <TrendLabel trend={trend} value={trendPercentage} />
      </div>
      <div className="h-12" aria-hidden>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 48 }}>
          <LineChart data={series.map(point => ({ ...point, time: Date.parse(point.date) }))} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
            {/* Scaled by date, so a pause in collection shows as a long gap */}
            <XAxis dataKey="time" type="number" scale="time" domain={['dataMin', 'dataMax']} hide />
            {/* At least ±10% of the value, so small wobbles do not look like swings */}
            <YAxis hide domain={[(min: number) => min * 0.9, (max: number) => max * 1.1]} />
            <Tooltip
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as SkillTrendSeries['series'][number] | undefined
                if (!active || !point) return null
                return (
                  <div className="rounded border bg-white px-2 py-1 text-xs shadow">
                    <span className="text-gray-500">{formatDate(point.date)}: </span>
                    <span className="font-semibold">{point.share.toFixed(2)}% of mentions</span>
                  </div>
                )
              }}
            />
            <Line
              type="linear"
              dataKey="share"
              stroke={TREND_COLORS[trend]}
              strokeWidth={1.75}
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </li>
  )
}

export function TrendLine({ skills }: { skills: SkillTrendSeries[] }) {
  const series = skills[0]?.series
  return (
    <Panel
      tour="trend-lines"
      title="Demand trend"
      description={series
        ? `Share of all skills mentioned, ${formatDate(series[0].date)} to ${formatDate(series[series.length - 1].date)}`
        : undefined}
    >
      {skills.length === 0 ? (
        <p className="text-sm text-gray-500">Trends need at least two daily snapshots.</p>
      ) : (
        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
          {skills.map(skill => <Sparkline key={skill.skillName} {...skill} />)}
        </ul>
      )}
    </Panel>
  )
}
