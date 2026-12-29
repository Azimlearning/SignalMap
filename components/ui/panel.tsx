import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface PanelProps {
  title: string
  description?: ReactNode
  action?: ReactNode
  id?: string
  tour?: string   // data-tour name for the guided tour
  className?: string
  children: ReactNode
}

// One card, one heading, one spacing scale for every section of the app.
export function Panel({ title, description, action, id, tour, className, children }: PanelProps) {
  return (
    <Card id={id} data-tour={tour} className={cn('scroll-mt-4 [--card-spacing:--spacing(5)]', className)}>
      <CardContent>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
          </div>
          {action}
        </div>
        {children}
      </CardContent>
    </Card>
  )
}
