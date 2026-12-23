import { useState } from 'react'
import {
  DEFAULT_FILTERS,
  DEFAULT_SORT,
  type CallFilters,
  type CallSort,
  type ToolCall,
} from '@shared/data/types'
import { CallDetails } from '../components/CallDetails'
import { CallTable } from '../components/CallTable'
import { StatsPanel } from '../components/StatsPanel'
import { Toolbar } from '../components/Toolbar'
import { filterCalls, nextSort, sortCalls } from '../lib/calls'

interface Props {
  calls: ToolCall[]
  flaggedIds: string[]
  onToggleFlag: (id: string) => void
}

export function CallLogPage({ calls, flaggedIds, onToggleFlag }: Props) {
  const [filters, setFilters] = useState<CallFilters>(DEFAULT_FILTERS)
  const [sort, setSort] = useState<CallSort>(DEFAULT_SORT)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Runs on every render, also when only the selection or the clock has changed.
  const visibleCalls = sortCalls(filterCalls(calls, filters), sort)

  return (
    <main className="page">
      <h1>Agent call log</h1>
      <Toolbar filters={filters} onChange={(patch) => setFilters({ ...filters, ...patch })} />
      <StatsPanel calls={visibleCalls} />
      <div className="log">
        <CallTable
          calls={visibleCalls}
          flaggedIds={flaggedIds}
          selectedId={selectedId}
          sort={sort}
          onSort={(key) => setSort(nextSort(sort, key))}
          onSelect={(id) => setSelectedId(id)}
          onToggleFlag={onToggleFlag}
        />
        <CallDetails calls={calls} selectedId={selectedId} />
      </div>
    </main>
  )
}
