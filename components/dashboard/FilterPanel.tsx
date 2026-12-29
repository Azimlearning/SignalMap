'use client'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CITY_LABELS, INDUSTRY_LABELS, SENIORITY_LABELS } from '@/lib/labels'
import type { DashboardFilters } from '@/lib/types'
import { countActiveFilters, useDashboardStore } from '@/store/dashboardStore'

const FILTERS: Array<{ key: keyof DashboardFilters; label: string; options: Record<string, string> }> = [
  { key: 'industry', label: 'Industry', options: { all: 'All industries', ...INDUSTRY_LABELS } },
  { key: 'city', label: 'City', options: { all: 'All cities', ...CITY_LABELS } },
  { key: 'seniority', label: 'Seniority', options: { all: 'All levels', ...SENIORITY_LABELS } },
]

interface FilterPanelProps {
  totalPostings: number
  uniqueSkills: number
}

export function FilterPanel({ totalPostings, uniqueSkills }: FilterPanelProps) {
  const filters = useDashboardStore(s => s.filters)
  const setFilter = useDashboardStore(s => s.setFilter)
  const resetFilters = useDashboardStore(s => s.resetFilters)
  const loadFromUrl = useDashboardStore(s => s.loadFromUrl)

  useEffect(() => {
    loadFromUrl()
  }, [loadFromUrl])

  return (
    <Card>
      <CardContent className="space-y-5">
        <section data-tour="filters" aria-labelledby="filters-heading" className="space-y-3">
          <div className="flex h-7 items-center justify-between">
            <h2 id="filters-heading" className="text-sm font-semibold text-gray-900">Filters</h2>
            {countActiveFilters(filters) > 0 && (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                Reset
              </Button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {FILTERS.map(({ key, label, options }) => (
              <div key={key} className="space-y-1.5">
                <span id={`filter-${key}`} className="text-xs font-medium text-gray-600">{label}</span>
                <Select items={options} value={filters[key]} onValueChange={v => setFilter(key, v ?? 'all')}>
                  <SelectTrigger
                    aria-labelledby={`filter-${key}`}
                    className="w-full data-[size=default]:h-11 lg:data-[size=default]:h-9"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {Object.entries(options).map(([value, text]) => (
                      <SelectItem key={value} value={value} className="py-2 lg:py-1.5">{text}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500">Filters apply to skills demand and salaries.</p>
        </section>

        <section aria-labelledby="dataset-heading" className="hidden space-y-2 border-t pt-4 lg:block">
          <h2 id="dataset-heading" className="text-sm font-semibold text-gray-900">Dataset</h2>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-gray-500">Postings</dt>
              <dd className="font-semibold tabular-nums">{totalPostings.toLocaleString('en-MY')}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-gray-500">Skills</dt>
              <dd className="font-semibold tabular-nums">{uniqueSkills.toLocaleString('en-MY')}</dd>
            </div>
          </dl>
          <p className="text-xs text-gray-500">Sources: Wobb, JSearch and 50 curated postings.</p>
        </section>
      </CardContent>
    </Card>
  )
}
