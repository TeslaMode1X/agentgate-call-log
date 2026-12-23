import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router'
import { fetchToolCalls } from '@shared/data/generate'
import type { ToolCall } from '@shared/data/types'
import { Header } from './components/Header'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { CallLogPage } from './pages/CallLogPage'
import { ReportPage } from './pages/ReportPage'

export function App() {
  const [calls, setCalls] = useState<ToolCall[] | null>(null)
  const [loadedAt, setLoadedAt] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())
  const [flaggedIds, setFlaggedIds] = useState<string[]>([])

  useEffect(() => {
    void fetchToolCalls().then((data) => {
      setCalls(data)
      setLoadedAt(Date.now())
    })
  }, [])

  // The clock for "Updated N s ago" lives here, so the whole tree renders every second.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const toggleFlag = (id: string) => {
    setFlaggedIds(
      flaggedIds.includes(id) ? flaggedIds.filter((other) => other !== id) : [...flaggedIds, id],
    )
  }

  return (
    <>
      <Header secondsAgo={Math.max(0, Math.round((now - loadedAt) / 1000))} />
      {calls === null ? (
        <p className="loading">Loading…</p>
      ) : (
        <Routes>
          <Route
            path="/"
            element={
              <CallLogPage calls={calls} flaggedIds={flaggedIds} onToggleFlag={toggleFlag} />
            }
          />
          <Route path="/analytics" element={<AnalyticsPage calls={calls} />} />
          <Route path="/report" element={<ReportPage calls={calls} flaggedIds={flaggedIds} />} />
        </Routes>
      )}
    </>
  )
}
