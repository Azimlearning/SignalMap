import type { Metadata } from 'next'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { CareerPathExplorer } from '@/components/career/CareerPathExplorer'
import { buttonVariants } from '@/components/ui/button'
import { computeCareerPaths } from '@/lib/pipeline/career-paths'
import { getJobs } from '@/lib/pipeline/dataset'

export const metadata: Metadata = {
  title: 'Career paths',
  description: 'Junior to lead career ladders by industry, with typical roles, skills and pay from Malaysian job postings.',
}

const MODULES = [
  { name: 'Talent market intelligence', href: '/dashboard' },
  { name: 'Career path navigator', href: '/career-path' },
  { name: 'Skill gap analysis', href: '/dashboard#analyser' },
  { name: 'Learning path recommender', href: '/dashboard#analyser' },
  { name: 'Employer intelligence', href: '/dashboard' },
]

export default function CareerPathPage() {
  const paths = computeCareerPaths(getJobs())
  const total = paths.reduce((sum, path) => sum + path.totalJobs, 0)

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Career path navigator</h1>
          <p className="mt-1 text-sm text-gray-500">
            What each step from junior to lead asks for and pays per month, from {total.toLocaleString('en-MY')} Malaysian
            job postings that name an industry.
          </p>
        </div>
        <Link
          href="/dashboard#analyser"
          className={buttonVariants({ size: 'lg', className: 'h-10 shrink-0 self-start px-4 sm:self-auto' })}
        >
          Analyse my fit
        </Link>
      </div>

      <CareerPathExplorer paths={paths} />

      <section className="mt-8 rounded-xl border border-brand-primary/20 bg-brand-primary/5 p-5">
        <h2 className="text-sm font-semibold text-brand-primary">Career OS modules in SignalMap</h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map(({ name, href }) => (
            <li key={name}>
              <Link
                href={href}
                className="flex min-h-11 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 font-medium text-gray-700 outline-none transition-colors hover:border-brand-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Check className="size-4 text-green-700" aria-hidden />
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
