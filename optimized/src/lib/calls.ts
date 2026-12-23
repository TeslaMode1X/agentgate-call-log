import type { CallFilters, CallSort, SortKey, ToolCall } from '@shared/data/types'

export function filterCalls(calls: ToolCall[], filters: CallFilters): ToolCall[] {
  const query = filters.query.trim().toLowerCase()
  return calls.filter((call) => {
    if (filters.verdict !== 'all' && call.verdict !== filters.verdict) return false
    if (filters.procedure !== 'all' && call.procedure !== filters.procedure) return false
    if (filters.model !== 'all' && call.model !== filters.model) return false
    // The text is built last, and only when there is something to search for.
    if (query === '') return true
    return `${call.id} ${call.sessionId} ${call.student} ${call.program} ${call.tool}`
      .toLowerCase()
      .includes(query)
  })
}

export function sortCalls(calls: ToolCall[], { key, direction }: CallSort): ToolCall[] {
  const sign = direction === 'asc' ? 1 : -1
  // ISO timestamps sort correctly as strings, so no Date objects are needed.
  return calls.toSorted((a, b) => (a[key] < b[key] ? -sign : a[key] > b[key] ? sign : 0))
}

/** A click on the active column flips the direction, another column starts ascending. */
export function nextSort(sort: CallSort, key: SortKey): CallSort {
  return { key, direction: sort.key === key && sort.direction === 'asc' ? 'desc' : 'asc' }
}

/** One pass for the counters and one sort for both percentiles. */
export function getStats(calls: ToolCall[]) {
  const counts = { allow: 0, confirm: 0, block: 0 }
  for (const call of calls) counts[call.verdict] += 1

  const latencies = calls.map((call) => call.latencyMs).sort((a, b) => a - b)
  const percentile = (share: number) => latencies[Math.floor((latencies.length - 1) * share)] ?? 0

  return {
    total: calls.length,
    allowed: counts.allow,
    confirmed: counts.confirm,
    blocked: counts.block,
    medianLatency: percentile(0.5),
    p95Latency: percentile(0.95),
  }
}

/** Calls per day, split by verdict. */
export function groupByDay(calls: ToolCall[]) {
  const days = new Map<string, { day: string; allow: number; confirm: number; block: number }>()
  for (const call of calls) {
    const date = call.at.slice(0, 10)
    let entry = days.get(date)
    if (!entry) days.set(date, (entry = { day: date.slice(5), allow: 0, confirm: 0, block: 0 }))
    entry[call.verdict] += 1
  }
  return [...days].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, entry]) => entry)
}

/** Number of calls, average latency and share of blocked calls for each value of `key`. */
export function summarizeBy(calls: ToolCall[], key: 'tool' | 'model') {
  const groups = new Map<string, { calls: number; latency: number; blocked: number }>()
  for (const call of calls) {
    let group = groups.get(call[key])
    if (!group) groups.set(call[key], (group = { calls: 0, latency: 0, blocked: 0 }))
    group.calls += 1
    group.latency += call.latencyMs
    if (call.verdict === 'block') group.blocked += 1
  }
  return [...groups]
    .map(([name, group]) => ({
      name,
      calls: group.calls,
      latency: Math.round(group.latency / group.calls),
      blockedShare: Math.round((group.blocked / group.calls) * 100),
    }))
    .sort((a, b) => (a.name < b.name ? -1 : 1))
}
