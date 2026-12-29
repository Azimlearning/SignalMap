import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const ringgit = (n: number) => `RM ${n.toLocaleString('en-MY')}`

export function formatSalary(min?: number, max?: number): string {
  if (!min && !max) return 'Salary not disclosed'
  if (min && max) return min === max ? ringgit(min) : `${ringgit(min)} – ${ringgit(max)}`
  return min ? `From ${ringgit(min)}` : `Up to ${ringgit(max!)}`
}

export function formatPercentChange(value?: number): string {
  if (value == null) return 'Too few postings'
  return `${value > 0 ? '+' : ''}${value}%`
}

// "2026-10-06" → "6 Oct 2026". Fixed locale and time zone, so server and browser agree.
export function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  })
}

// Graduan is Talentbank's job board. Its job list reads `search`; it ignores any other name.
export function jobSearchUrl(keyword: string): string {
  return `https://graduan.com/job?search=${encodeURIComponent(keyword)}`
}
