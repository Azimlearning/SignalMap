import type { Metadata } from 'next'
import { Clock } from 'lucide-react'
import { FitAnalyser } from '@/components/candidate/FitAnalyser'
import { DemandHeatmap } from '@/components/charts/DemandHeatmap'
import { TrendLine } from '@/components/charts/TrendLine'
import { DemandMap } from '@/components/dashboard/DemandMap'
import { FilterPanel } from '@/components/dashboard/FilterPanel'
import { SalaryBands } from '@/components/dashboard/SalaryBands'
import { TrendingSkills } from '@/components/dashboard/TrendingSkills'
import { buttonVariants } from '@/components/ui/button'
import { computeHeatmap, getSkillDemand, getTrendingSkills, getTrendResponse } from '@/lib/pipeline/aggregator'
import { getJobs, getPipelineStatus } from '@/lib/pipeline/dataset'
import { getTrendStart } from '@/lib/pipeline/history'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Demand dashboard',
  description: 'The most requested skills in Malaysian job postings, with trends, salaries and a personal fit analyser.',
}

// Rendered at build time: the data only changes with a deploy. Filters fetch from the browser.
export default function DashboardPage() {
  const jobs = getJobs()
  const status = getPipelineStatus()
  const skills = getSkillDemand(jobs)
  const trendSince = getTrendStart()

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Malaysia talent demand</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500">
            <Clock className="size-3.5 shrink-0" aria-hidden />
            {status.totalJobs.toLocaleString('en-MY')} job postings
            {status.latestSnapshot && `, collected up to ${formatDate(status.latestSnapshot)}`}
          </p>
        </div>
        <a href="#analyser" className={buttonVariants({ size: 'lg', className: 'h-10 self-start px-4 sm:self-auto' })}>
          Analyse my fit
        </a>
      </div>

      <div className="flex flex-col items-start gap-5 lg:flex-row">
        <div className="w-full lg:sticky lg:top-6 lg:w-56 lg:shrink-0">
          <FilterPanel totalPostings={status.totalJobs} uniqueSkills={status.uniqueSkills} />
        </div>

        <div className="w-full min-w-0 flex-1 space-y-5">
          <DemandMap initialSkills={skills} trendSince={trendSince} />
          <div className="grid gap-5 xl:grid-cols-2">
            <TrendingSkills skills={getTrendingSkills(jobs, 8)} since={trendSince} />
            <SalaryBands initialSkills={skills} />
          </div>
          <DemandHeatmap data={computeHeatmap(jobs)} />
          <TrendLine skills={getTrendResponse(jobs, 6).skills} />
          <FitAnalyser />
        </div>
      </div>
    </div>
  )
}
