import { useCallback, useMemo, useState } from 'react'
import {
  DEFAULT_FILTERS,
  DEFAULT_SORT,
  type CallFilters,
  type CallSort,
  type SortKey,
  type ToolCall,
} from '@shared/data/types'
import { filterCalls, nextSort, sortCalls } from '../lib/calls'

/** Filter and sort state of the log together with the rows derived from it. */
export function useCallLog(calls: ToolCall[]) {
  const [filters, setFilters] = useState<CallFilters>(DEFAULT_FILTERS)
  const [sort, setSort] = useState<CallSort>(DEFAULT_SORT)

  // Two steps: a new sort order does not filter again, and other state changes do neither.
  const filteredCalls = useMemo(() => filterCalls(calls, filters), [calls, filters])
  const visibleCalls = useMemo(() => sortCalls(filteredCalls, sort), [filteredCalls, sort])

  const changeFilters = useCallback((patch: Partial<CallFilters>) => {
    setFilters((current) => ({ ...current, ...patch }))
  }, [])
  const changeSort = useCallback((key: SortKey) => {
    setSort((current) => nextSort(current, key))
  }, [])

  return { filters, sort, visibleCalls, changeFilters, changeSort }
}
