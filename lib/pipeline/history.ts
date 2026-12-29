import * as fs from 'node:fs'
import * as path from 'node:path'
import type { SkillDemand, SkillTrendSeries, Trend } from '@/lib/types'
import { skillKey } from './skills'

export interface SkillSnapshot {
  date: string                    // YYYY-MM-DD
  totalJobs: number
  skills: Record<string, number>  // skill name as scraped → posting count
}

export interface NormalizedSnapshot {
  date: string
  mentions: number                // sum of every skill count
  counts: Map<string, number>     // skillKey → posting count
}

const HISTORY_DIR = path.join(process.cwd(), 'lib', 'data', 'history')
const WINDOW_SNAPSHOTS = 31        // 30 days when collection runs daily
const MIN_COUNT = 20              // below this in either snapshot, a percentage is noise
const STABLE_BAND = 5             // ±5% counts as stable

const snapshotCache = new Map<string, NormalizedSnapshot | null>()

export function listSnapshotDates(): string[] {
  if (!fs.existsSync(HISTORY_DIR)) return []
  return fs
    .readdirSync(HISTORY_DIR)
    .filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .map(f => f.replace('.json', ''))
    .sort()
}

export function normalizeSnapshot(raw: SkillSnapshot): NormalizedSnapshot {
  const counts = new Map<string, number>()
  let mentions = 0
  for (const [name, count] of Object.entries(raw.skills)) {
    const key = skillKey(name)
    counts.set(key, (counts.get(key) ?? 0) + count)
    mentions += count
  }
  return { date: raw.date, mentions, counts }
}

function loadSnapshot(date: string): NormalizedSnapshot | null {
  const cached = snapshotCache.get(date)
  if (cached !== undefined) return cached

  let snapshot: NormalizedSnapshot | null = null
  try {
    const text = fs.readFileSync(path.join(HISTORY_DIR, `${date}.json`), 'utf-8')
    snapshot = normalizeSnapshot(JSON.parse(text) as SkillSnapshot)
  } catch (error) {
    console.error(`[pipeline] snapshot ${date} could not be read`, error)
  }
  snapshotCache.set(date, snapshot)
  return snapshot
}

// The newest snapshots, counted rather than dated: after a pause in collection the window reaches
// back across the gap instead of shrinking to one point. Screens name its start date.
export function windowDates(dates: string[], size = WINDOW_SNAPSHOTS): string[] {
  return dates.slice(-size)
}

// The date trends are measured from, or null when there is nothing to compare yet.
export function getTrendStart(): string | null {
  const dates = windowDates(listSnapshotDates())
  return dates.length > 1 ? dates[0] : null
}

function shareOf(snapshot: NormalizedSnapshot, key: string): number {
  return snapshot.mentions > 0 ? ((snapshot.counts.get(key) ?? 0) / snapshot.mentions) * 100 : 0
}

// The dataset only ever grows, so raw counts rise for every skill. Comparing each skill's share
// of all skill mentions shows which ones actually gained or lost ground.
export function computeTrend(
  key: string,
  base: NormalizedSnapshot,
  latest: NormalizedSnapshot,
): { trend: Trend; trendPercentage?: number } {
  const enough = (s: NormalizedSnapshot) => (s.counts.get(key) ?? 0) >= MIN_COUNT
  if (base.date === latest.date || !enough(base) || !enough(latest)) return { trend: 'stable' }

  const change = Math.round((shareOf(latest, key) / shareOf(base, key) - 1) * 100)
  const trend: Trend = change > STABLE_BAND ? 'rising' : change < -STABLE_BAND ? 'falling' : 'stable'
  return { trend, trendPercentage: change }
}

export function withTrends(skills: SkillDemand[]): SkillDemand[] {
  const dates = windowDates(listSnapshotDates())
  if (dates.length < 2) return skills
  const base = loadSnapshot(dates[0])
  const latest = loadSnapshot(dates[dates.length - 1])
  if (!base || !latest) return skills
  return skills.map(skill => ({ ...skill, ...computeTrend(skillKey(skill.skillName), base, latest) }))
}

export function getTrendSeries(skills: SkillDemand[]): SkillTrendSeries[] {
  const snapshots = windowDates(listSnapshotDates())
    .map(loadSnapshot)
    .filter((s): s is NormalizedSnapshot => s !== null)
  if (snapshots.length < 2) return []

  const base = snapshots[0]
  const latest = snapshots[snapshots.length - 1]
  return skills.map(({ skillName }) => {
    const key = skillKey(skillName)
    return {
      skillName,
      ...computeTrend(key, base, latest),
      series: snapshots.map(s => ({
        date: s.date,
        count: s.counts.get(key) ?? 0,
        share: Math.round(shareOf(s, key) * 1000) / 1000,
      })),
    }
  })
}
