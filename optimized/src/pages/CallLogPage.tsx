import { useState } from 'react'
import type { ToolCall } from '@shared/data/types'
import { CallDetails } from '../components/CallDetails'
import { CallTable } from '../components/CallTable'
import { StatsPanel } from '../components/StatsPanel'
import { Toolbar } from '../components/Toolbar'
import { useCallLog } from '../hooks/useCallLog'

interface Props {
  calls: ToolCall[]
  flaggedIds: ReadonlySet<string>
  onToggleFlag: (id: string) => void
}

export function CallLogPage({ calls, flaggedIds, onToggleFlag }: Props) {
  const { filters, sort, visibleCalls, changeFilters, changeSort } = useCallLog(calls)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  return (
    <main className="page">
      <h1>Agent call log</h1>
      <Toolbar filters={filters} onChange={changeFilters} />
      <StatsPanel calls={visibleCalls} />
      <div className="log">
        <CallTable
          calls={visibleCalls}
          flaggedIds={flaggedIds}
          selectedId={selectedId}
          sort={sort}
          onSort={changeSort}
          onSelect={setSelectedId}
          onToggleFlag={onToggleFlag}
        />
        <CallDetails calls={calls} selectedId={selectedId} />
      </div>
    </main>
  )
}
