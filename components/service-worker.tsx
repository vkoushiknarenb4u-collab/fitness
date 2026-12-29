'use client'

import { useEffect } from 'react'

export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`)
      .catch((error) => console.log('Service worker registration failed:', error))
    // Ask the browser not to evict saved workouts when storage runs low.
    void navigator.storage?.persist?.()
  }, [])
  return null
}
