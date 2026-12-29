'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/career-path', label: 'Career paths' },
]

export function NavLinks() {
  const pathname = usePathname()
  return (
    <div data-tour="nav" className="flex items-center gap-1 text-sm">
      {LINKS.map(({ href, label }) => {
        const isActive = pathname === href
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex h-11 items-center whitespace-nowrap rounded-md px-2.5 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white sm:h-9 sm:px-3',
              isActive ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white',
            )}
          >
            {label}
          </Link>
        )
      })}
    </div>
  )
}
