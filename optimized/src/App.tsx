import { lazy, useCallback, useEffect, useState } from 'react'
import { Route, Routes } from 'react-router'
import { fetchToolCalls } from '@shared/data/generate'
import type { ToolCall } from '@shared/data/types'
import { Header } from './components/Header'
import { LazyBoundary } from './components/LazyBoundary'
import { CallLogPage } from './pages/CallLogPage'
import { loadAnalyticsPage, loadReportPage } from './pages/loaders'

// Each page brings its own heavy library, so it is a separate chunk. The call log is the start
// page and stays in the main bundle: loading it lazily would only add a request.
const AnalyticsPage = lazy(loadAnalyticsPage)
const ReportPage = lazy(loadReportPage)

export function App() {
  const [calls, setCalls] = useState<ToolCall[] | null>(null)
  const [loadedAt, setLoadedAt] = useState(() => Date.now())
  const [flaggedIds, setFlaggedIds] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    void fetchToolCalls().then((data) => {
      setCalls(data)
      setLoadedAt(Date.now())
    })
  }, [])

  // The functional update needs no `flaggedIds` dependency, so the reference never changes.
  const toggleFlag = useCallback((id: string) => {
    setFlaggedIds((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }, [])

  return (
    <>
      <Header loadedAt={loadedAt} />
      {calls === null ? (
        <p className="loading">Loading…</p>
      ) : (
        <LazyBoundary>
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
        </LazyBoundary>
      )}
    </>
  )
}
