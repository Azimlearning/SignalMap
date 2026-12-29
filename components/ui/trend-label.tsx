import { Minus, TrendingDown, TrendingUp } from 'lucide-react'
import type { Trend } from '@/lib/types'
import { cn, formatPercentChange } from '@/lib/utils'

const STYLE: Record<Trend, { icon: typeof Minus; className: string; word: string }> = {
  rising: { icon: TrendingUp, className: 'text-green-700', word: 'Rising' },
  stable: { icon: Minus, className: 'text-gray-500', word: 'Stable' },
  falling: { icon: TrendingDown, className: 'text-red-700', word: 'Falling' },
}

// Icon plus number, so the trend never depends on colour alone.
export function TrendLabel({ trend, value, className }: { trend: Trend; value?: number; className?: string }) {
  const { icon: Icon, className: color, word } = STYLE[trend]
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-semibold tabular-nums', color, className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="sr-only">{word}</span>
      {formatPercentChange(value)}
    </span>
  )
}
