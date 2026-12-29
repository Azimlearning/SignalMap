import type { City, Industry, Seniority, Trend } from '@/lib/types'

// Display names, option order and trend colours. Every screen and API route reads these,
// and the key order doubles as the list of valid filter values.

export const INDUSTRY_LABELS: Record<Industry, string> = {
  technology: 'Technology',
  finance: 'Finance',
  healthcare: 'Healthcare',
  engineering: 'Engineering',
  education: 'Education',
  retail: 'Retail',
  manufacturing: 'Manufacturing',
  hospitality: 'Hospitality & events',
  marketing: 'Sales & marketing',
  creative: 'Creative & media',
  business: 'Business & operations',
  other: 'Other',
}

export const CITY_LABELS: Record<City, string> = {
  'kuala-lumpur': 'Kuala Lumpur',
  selangor: 'Selangor',
  penang: 'Penang',
  johor: 'Johor',
  remote: 'Remote',
  other: 'Other',
}

export const SENIORITY_LABELS: Record<Seniority, string> = {
  junior: 'Junior',
  mid: 'Mid-level',
  senior: 'Senior',
  lead: 'Lead / Manager',
}

export const INDUSTRIES = Object.keys(INDUSTRY_LABELS) as Industry[]
export const NAMED_INDUSTRIES = INDUSTRIES.filter(i => i !== 'other')
export const CITIES = Object.keys(CITY_LABELS) as City[]
export const SENIORITIES = Object.keys(SENIORITY_LABELS) as Seniority[]

export const TREND_COLORS: Record<Trend, string> = {
  rising: 'var(--color-brand-rising)',
  stable: 'var(--color-brand-primary)',
  falling: 'var(--color-brand-falling)',
}
