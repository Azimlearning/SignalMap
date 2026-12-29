'use client'
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { buildTour, type TourConfig } from './tour-config'

declare global {
  interface Window {
    OB_CONFIG?: TourConfig
  }
}

const SCRIPT_SRC = '/onboarding/ob-tour.js'

// Loads the welcome slides and guided tour. Progress is kept in this browser only.
export function Onboarding({ dataDate }: { dataDate: string }) {
  const router = useRouter()
  const routerRef = useRef(router)

  useEffect(() => {
    routerRef.current = router
  }, [router])

  useEffect(() => {
    if (document.querySelector(`script[src="${SCRIPT_SRC}"]`)) return
    window.OB_CONFIG = buildTour(dataDate, {
      navigate: route => routerRef.current.push(route),
      onRoute: route => window.location.pathname === route,
    })
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    document.body.appendChild(script)
  }, [dataDate])

  return null
}
