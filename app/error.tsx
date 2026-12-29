'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import { Button, buttonVariants } from '@/components/ui/button'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <h1 className="text-xl font-bold text-gray-900">This page could not load</h1>
      <p className="mt-2 text-sm text-gray-600">Something went wrong on our side. Trying again usually fixes it.</p>
      <div className="mt-6 flex gap-3">
        <Button size="lg" onClick={reset}>Try again</Button>
        <Link href="/" className={buttonVariants({ variant: 'outline', size: 'lg' })}>Go to the home page</Link>
      </div>
    </div>
  )
}
