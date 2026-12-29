'use client'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import { SAMPLE_SKILLS, SAMPLE_SKILLS_EVENT } from '@/components/onboarding/tour-config'
import { Button } from '@/components/ui/button'
import { ErrorNotice } from '@/components/ui/error-notice'
import { Panel } from '@/components/ui/panel'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchApi } from '@/lib/api/client'
import type { CandidateAnalysis } from '@/lib/types'
import { FitScoreCard } from './FitScoreCard'
import { mergeSkills, SkillInput } from './SkillInput'

type AnalysisState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: CandidateAnalysis; isWriting: boolean }
  | { status: 'error'; message: string }

function requestAnalysis(skills: string[], summary: boolean): Promise<CandidateAnalysis> {
  return fetchApi<CandidateAnalysis>('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skills, summary }),
  }, 30_000)
}

export function FitAnalyser() {
  const [skills, setSkills] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [state, setState] = useState<AnalysisState>({ status: 'idle' })
  const latestRun = useRef(0)
  const isLoading = state.status === 'loading'

  // The guided tour asks for sample skills. Skills the visitor already entered are kept.
  useEffect(() => {
    const fillSample = () => setSkills(current => (current.length > 0 ? current : SAMPLE_SKILLS))
    window.addEventListener(SAMPLE_SKILLS_EVENT, fillSample)
    return () => window.removeEventListener(SAMPLE_SKILLS_EVENT, fillSample)
  }, [])

  async function analyse() {
    if (isLoading) return
    // Include a skill that was typed but not added yet
    const all = mergeSkills(skills, draft)
    if (all.length === 0) return
    setSkills(all)
    setDraft('')
    setState({ status: 'loading' })
    const run = ++latestRun.current
    let data: CandidateAnalysis
    try {
      data = await requestAnalysis(all, false)
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Something went wrong. Please try again.',
      })
      return
    }

    // Show the result now; the AI summary takes a few seconds and replaces the plain one
    const wantsSummary = data.closestPostings > 0
    setState({ status: 'success', data, isWriting: wantsSummary })
    if (!wantsSummary) return
    const withSummary = await requestAnalysis(all, true).catch(() => data)
    if (run === latestRun.current) setState({ status: 'success', data: withSummary, isWriting: false })
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void analyse()
  }

  const isStale = state.status === 'success' && skills.join('|') !== state.data.inputSkills.join('|')

  return (
    <Panel
      id="analyser"
      title="Personal fit analyser"
      description="Compare your skills with the job postings most like your profile"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <SkillInput
          skills={skills}
          draft={draft}
          onSkillsChange={setSkills}
          onDraftChange={setDraft}
          disabled={isLoading}
        />
        <Button
          type="submit"
          data-tour="fit-run"
          disabled={isLoading || (skills.length === 0 && !draft.trim())}
          className="h-11 w-full sm:w-auto sm:min-w-48"
          size="lg"
        >
          {isLoading && <LoaderCircle className="animate-spin" aria-hidden />}
          {isLoading ? 'Analysing your fit' : isStale ? 'Update my result' : 'Analyse my fit'}
        </Button>
      </form>

      <div aria-live="polite" className="empty:hidden mt-6">
        {isLoading && <ResultSkeleton />}
        {state.status === 'error' && <ErrorNotice message={state.message} onRetry={analyse} />}
        {state.status === 'success' && <FitScoreCard analysis={state.data} isStale={isStale} isWriting={state.isWriting} />}
      </div>
    </Panel>
  )
}

function ResultSkeleton() {
  return (
    <div className="space-y-4">
      <span className="sr-only">Analysing your fit</span>
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <Skeleton className="size-32 shrink-0 rounded-full" />
        <div className="w-full flex-1 space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-52 rounded-lg" />
        <Skeleton className="h-52 rounded-lg" />
      </div>
    </div>
  )
}
