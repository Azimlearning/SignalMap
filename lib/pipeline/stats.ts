// Small counting helpers shared by the aggregations.

export function increment<K>(map: Map<K, number>, key: K): void {
  map.set(key, (map.get(key) ?? 0) + 1)
}

export function topKeys<K>(map: Map<K, number>, limit: number): K[] {
  return Array.from(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key]) => key)
}

export function average(values: Array<number | undefined>): number | undefined {
  const known = values.filter((v): v is number => v != null)
  if (known.length === 0) return undefined
  return Math.round(known.reduce((sum, v) => sum + v, 0) / known.length)
}

export function percentage(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0
}
