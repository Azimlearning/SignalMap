import { cn } from '@/lib/utils'

// Colours and rules: docs/brand/BRAND.md. The favicon and app icons use the same shapes.
const INK = '#3730A3'
const ACCENT = '#14B8A6'

// The map pin with a rising chart. On brand indigo it needs no tile, so only the pin is drawn.
export function LogoMark({ className, onIndigo = false }: { className?: string; onIndigo?: boolean }) {
  return (
    <svg viewBox={onIndigo ? '5 2.5 22 27' : '0 0 32 32'} className={className} aria-hidden>
      {!onIndigo && <rect width="32" height="32" rx="8" fill={INK} />}
      <path d="M16 28.4c-1.3 0-9.9-7.6-9.9-15a9.9 9.9 0 0 1 19.8 0c0 7.4-8.6 15-9.9 15z" fill="#fff" />
      <rect x="10.4" y="14" width="3" height="4.2" rx="1" fill={INK} />
      <rect x="14.5" y="11.2" width="3" height="7" rx="1" fill={INK} />
      <rect x="18.6" y="8.2" width="3" height="10" rx="1" fill={ACCENT} />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('whitespace-nowrap font-brand font-extrabold leading-none tracking-[-0.035em]', className)}>
      SignalMap
    </span>
  )
}
