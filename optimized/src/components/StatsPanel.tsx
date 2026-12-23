import { memo } from 'react'
import type { ToolCall } from '@shared/data/types'
import { getStats } from '../lib/calls'
import { formatNumber, formatPercent } from '../lib/format'

/** Computes the statistics only when `calls` changes, because memo skips every other render. */
export const StatsPanel = memo(function StatsPanel({ calls }: { calls: ToolCall[] }) {
  const stats = getStats(calls)
  const items = [
    { label: 'Calls', value: formatNumber(stats.total) },
    { label: 'Allowed', value: formatPercent(stats.allowed, stats.total) },
    { label: 'Sent to staff', value: formatPercent(stats.confirmed, stats.total) },
    { label: 'Blocked', value: formatPercent(stats.blocked, stats.total) },
    { label: 'Median latency', value: `${stats.medianLatency} ms` },
    { label: '95th percentile', value: `${stats.p95Latency} ms` },
  ]
  return (
    <dl className="stats">
      {items.map((item) => (
        <div key={item.label} className="stat">
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
})
