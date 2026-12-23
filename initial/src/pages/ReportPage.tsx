import type { ToolCall } from '@shared/data/types'
import { summarizeBy } from '../lib/calls'
import { formatNumber } from '../lib/format'
import { downloadReport } from '../lib/pdf'

interface Props {
  calls: ToolCall[]
  flaggedIds: string[]
}

export function ReportPage({ calls, flaggedIds }: Props) {
  const tools = summarizeBy(calls, 'tool')
  const flaggedCalls = calls.filter((call) => flaggedIds.includes(call.id))

  return (
    <main className="page">
      <h1>Report</h1>
      <section className="card">
        <h2>Summary by tool</h2>
        <table className="report">
          <thead>
            <tr>
              <th>Tool</th>
              <th className="numeric">Calls</th>
              <th className="numeric">Average latency</th>
              <th className="numeric">Blocked</th>
            </tr>
          </thead>
          <tbody>
            {tools.map((tool) => (
              <tr key={tool.name}>
                <td>{tool.name}</td>
                <td className="numeric">{formatNumber(tool.calls)}</td>
                <td className="numeric">{tool.latency} ms</td>
                <td className="numeric">{tool.blockedShare}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="muted">
        The PDF also lists the calls flagged in the log ({flaggedCalls.length}).
      </p>
      <div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => downloadReport(tools, flaggedCalls)}
        >
          Download PDF
        </button>
      </div>
    </main>
  )
}
