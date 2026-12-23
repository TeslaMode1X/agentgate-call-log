import { useEffect, useState } from 'react'

/** Owns the one-second clock, so a tick renders this label and nothing else. */
export function FreshnessLabel({ loadedAt }: { loadedAt: number }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <span className="muted">Updated {Math.max(0, Math.round((now - loadedAt) / 1000))} s ago</span>
  )
}
