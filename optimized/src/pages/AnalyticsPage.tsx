import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { VERDICT_LABELS } from '@shared/data/labels'
import type { ToolCall } from '@shared/data/types'
import { groupByDay, summarizeBy } from '../lib/calls'

export default function AnalyticsPage({ calls }: { calls: ToolCall[] }) {
  const days = useMemo(() => groupByDay(calls), [calls])
  const tools = useMemo(() => summarizeBy(calls, 'tool'), [calls])
  const models = useMemo(() => summarizeBy(calls, 'model'), [calls])

  return (
    <main className="page">
      <h1>Analytics</h1>
      <div className="charts">
        <section className="card">
          <h2>Calls per day by verdict</h2>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={days}>
              <CartesianGrid vertical={false} stroke="#e2e5ee" />
              <XAxis dataKey="day" minTickGap={32} />
              <YAxis width={36} />
              <Tooltip />
              <Legend />
              <Area
                dataKey="allow"
                name={VERDICT_LABELS.allow}
                stackId="v"
                fill="#16a34a"
                stroke="#15803d"
                isAnimationActive={false}
              />
              <Area
                dataKey="confirm"
                name={VERDICT_LABELS.confirm}
                stackId="v"
                fill="#f59e0b"
                stroke="#b45309"
                isAnimationActive={false}
              />
              <Area
                dataKey="block"
                name={VERDICT_LABELS.block}
                stackId="v"
                fill="#dc2626"
                stroke="#b91c1c"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section className="card">
          <h2>Average controller latency by tool, ms</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={tools} layout="vertical">
              <CartesianGrid horizontal={false} stroke="#e2e5ee" />
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="latency" name="Latency, ms" fill="#4f46e5" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </section>
        <section className="card">
          <h2>Blocked calls by agent, %</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={models}>
              <CartesianGrid vertical={false} stroke="#e2e5ee" />
              <XAxis dataKey="name" />
              <YAxis width={36} />
              <Tooltip />
              <Bar
                dataKey="blockedShare"
                name="Blocked, %"
                fill="#4f46e5"
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>
    </main>
  )
}
