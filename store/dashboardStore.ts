'use client'
import { create } from 'zustand'
import { fetchApi } from '@/lib/api/client'
import { CITIES, INDUSTRIES, SENIORITIES } from '@/lib/labels'
import type { DashboardFilters, SkillDemand } from '@/lib/types'

interface DashboardState {
  filters: DashboardFilters
  // Results for the active filters. null means unfiltered: show what the server rendered.
  skills: SkillDemand[] | null
  isLoading: boolean
  error: string | null
  setFilter: (key: keyof DashboardFilters, value: string) => void
  resetFilters: () => void
  loadFromUrl: () => void
  refresh: () => Promise<void>
}

const NO_FILTERS: DashboardFilters = { industry: 'all', city: 'all', seniority: 'all' }

const FILTER_VALUES: Record<keyof DashboardFilters, readonly string[]> = {
  industry: INDUSTRIES,
  city: CITIES,
  seniority: SENIORITIES,
}

const FILTER_KEYS = Object.keys(NO_FILTERS) as Array<keyof DashboardFilters>

function toParams(filters: DashboardFilters): URLSearchParams {
  const active = FILTER_KEYS.filter(key => filters[key] !== 'all')
  return new URLSearchParams(active.map(key => [key, filters[key]]))
}

export function countActiveFilters(filters: DashboardFilters): number {
  return FILTER_KEYS.filter(key => filters[key] !== 'all').length
}

let pending: AbortController | null = null

export const useDashboardStore = create<DashboardState>()((set, get) => {
  // Filters live in the URL, so a refresh or a shared link keeps the same view.
  function apply(filters: DashboardFilters) {
    set({ filters })
    const query = toParams(filters).toString()
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
    void get().refresh()
  }

  return {
    filters: NO_FILTERS,
    skills: null,
    isLoading: false,
    error: null,

    setFilter: (key, value) => {
      const isValid = value === 'all' || FILTER_VALUES[key].includes(value)
      if (isValid) apply({ ...get().filters, [key]: value })
    },

    resetFilters: () => apply(NO_FILTERS),

    loadFromUrl: () => {
      const params = new URLSearchParams(window.location.search)
      const entries = FILTER_KEYS.map(key => {
        const value = params.get(key)
        return [key, value && FILTER_VALUES[key].includes(value) ? value : 'all']
      })
      set({ filters: Object.fromEntries(entries) as DashboardFilters })
      void get().refresh()
    },

    refresh: async () => {
      // Cancel the previous request so a slow old answer cannot replace a newer one
      pending?.abort()
      const { filters } = get()
      if (countActiveFilters(filters) === 0) {
        set({ skills: null, isLoading: false, error: null })
        return
      }

      const request = new AbortController()
      pending = request
      set({ isLoading: true, error: null })
      try {
        const skills = await fetchApi<SkillDemand[]>(
          `/api/data/skills?${toParams(filters)}&limit=20`,
          { signal: request.signal },
        )
        set({ skills, isLoading: false })
      } catch (error) {
        if (request.signal.aborted) return
        set({ isLoading: false, error: error instanceof Error ? error.message : 'Something went wrong.' })
      }
    },
  }
})
