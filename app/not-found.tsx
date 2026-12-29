import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <h1 className="text-xl font-bold text-gray-900">Page not found</h1>
      <p className="mt-2 text-sm text-gray-600">The link may be old or mistyped.</p>
      <Link href="/dashboard" className={buttonVariants({ size: 'lg', className: 'mt-6' })}>
        Open the dashboard
      </Link>
    </div>
  )
}
