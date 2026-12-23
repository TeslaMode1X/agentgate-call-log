import _ from 'lodash'
import { VERDICT_LABELS } from '@shared/data/labels'
import type { CallFilters, CallSort, SortKey, ToolCall, Verdict } from '@shared/data/types'

export function filterCalls(calls: ToolCall[], filters: CallFilters): ToolCall[] {
  return calls.filter((call) => {
    const text = [call.id, call.sessionId, call.student, call.program, call.tool].join(' ')
    return (
      text.toLowerCase().includes(filters.query.trim().toLowerCase()) &&
      (filters.verdict === 'all' || call.verdict === filters.verdict) &&
      (filters.procedure === 'all' || call.procedure === filters.procedure) &&
      (filters.model === 'all' || call.model === filters.model)
    )
  })
}

export function sortCalls(calls: ToolCall[], sort: CallSort): ToolCall[] {
  return _.orderBy(
    calls,
    [(call) => (sort.key === 'at' ? new Date(call.at).getTime() : call[sort.key])],
    [sort.direction],
  )
}

/** A click on the active column flips the direction, another column starts ascending. */
export function nextSort(sort: CallSort, key: SortKey): CallSort {
  return { key, direction: sort.key === key && sort.direction === 'asc' ? 'desc' : 'asc' }
}

function percentile(calls: ToolCall[], share: number): number {
  const sorted = _.sortBy(calls, 'latencyMs')
  return sorted[Math.floor((sorted.length - 1) * share)]?.latencyMs ?? 0
}

export function getStats(calls: ToolCall[]) {
  return {
    total: calls.length,
    allowed: calls.filter((call) => call.verdict === 'allow').length,
    confirmed: calls.filter((call) => call.verdict === 'confirm').length,
    blocked: calls.filter((call) => call.verdict === 'block').length,
    medianLatency: percentile(calls, 0.5),
    p95Latency: percentile(calls, 0.95),
  }
}

const VERDICTS = Object.keys(VERDICT_LABELS) as Verdict[]

/** Calls per day, split by verdict. */
export function groupByDay(calls: ToolCall[]) {
  const days = _.uniq(calls.map((call) => call.at.slice(0, 10))).sort()
  return days.map((day) => {
    const ofDay = calls.filter((call) => call.at.startsWith(day))
    const counts = VERDICTS.map((verdict) => [verdict, _.filter(ofDay, { verdict }).length])
    return { day: day.slice(5), ...(Object.fromEntries(counts) as Record<Verdict, number>) }
  })
}

/** Number of calls, average latency and share of blocked calls for each value of `key`. */
export function summarizeBy(calls: ToolCall[], key: 'tool' | 'model') {
  const groups = Object.entries(_.groupBy(calls, key)).map(([name, items]) => ({
    name,
    calls: items.length,
    latency: Math.round(_.meanBy(items, 'latencyMs')),
    blockedShare: Math.round((_.filter(items, { verdict: 'block' }).length / items.length) * 100),
  }))
  return _.sortBy(groups, 'name')
}
