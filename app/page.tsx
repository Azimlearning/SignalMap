import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { NAMED_INDUSTRIES } from "@/lib/labels"
import { getPipelineStatus } from "@/lib/pipeline/dataset"
import { cn, formatDate } from "@/lib/utils"

export default function HomePage() {
  const { totalJobs, uniqueSkills, latestSnapshot } = getPipelineStatus()

  const stats = [
    { value: totalJobs.toLocaleString("en-MY"), label: "Job postings indexed", color: "text-brand-primary" },
    { value: uniqueSkills.toLocaleString("en-MY"), label: "Skills tracked", color: "text-teal-700" },
    { value: String(NAMED_INDUSTRIES.length), label: "Industries covered", color: "text-green-700" },
  ]

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col items-center justify-center px-4 py-12 text-center">
      <Badge variant="secondary" className="mb-6">
        Talentbank Tech Hackathon 2026
      </Badge>

      <h1 className="mb-6 max-w-3xl text-balance text-4xl font-bold leading-tight text-gray-900 sm:text-5xl lg:text-6xl">
        See what Malaysia is{" "}
        <span className="text-brand-primary">hiring for.</span>
        <br />
        Know where you{" "}
        <span className="text-teal-700">fit.</span>
      </h1>

      <p className="mb-10 max-w-2xl text-pretty text-lg leading-relaxed text-gray-600">
        SignalMap reads real Malaysian job postings and shows the skills, salaries
        and roles behind them, so you can plan your career with data instead of guesswork.
      </p>

      <div className="flex w-full max-w-xs flex-col justify-center gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:gap-4">
        <Link
          href="/dashboard#analyser"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-11 bg-brand-primary px-8 text-white hover:bg-brand-primary/90"
          )}
        >
          Analyse my fit
        </Link>
        <Link
          href="/dashboard"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-8")}
        >
          View demand dashboard
        </Link>
      </div>

      <dl data-tour="home-stats" className="mt-14 grid max-w-xl grid-cols-3 gap-6 sm:gap-10">
        {stats.map(({ value, label, color }) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="mt-1 text-sm text-gray-500">{label}</dt>
            <dd className={cn("text-2xl font-bold tabular-nums sm:text-3xl", color)}>{value}</dd>
          </div>
        ))}
      </dl>
      {latestSnapshot && (
        <p className="mt-6 text-xs text-gray-500">Data collected up to {formatDate(latestSnapshot)}</p>
      )}
    </div>
  )
}
