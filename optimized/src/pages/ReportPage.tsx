import { useMemo, useState } from 'react'
import type { ToolCall } from '@shared/data/types'
import { summarizeBy } from '../lib/calls'
import { formatNumber } from '../lib/format'

interface Props {
  calls: ToolCall[]
  flaggedIds: ReadonlySet<string>
}

export default function ReportPage({ calls, flaggedIds }: Props) {
  const [exportState, setExportState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const tools = useMemo(() => summarizeBy(calls, 'tool'), [calls])
  const flaggedCalls = useMemo(
    () => calls.filter((call) => flaggedIds.has(call.id)),
    [calls, flaggedIds],
  )

  // jsPDF is the largest dependency and few visits need it, so it loads on the first export.
  const exportPdf = async () => {
    setExportState('busy')
    try {
      const { downloadReport } = await import('../lib/pdf')
      downloadReport(tools, flaggedCalls)
      setExportState('idle')
    } catch {
      setExportState('failed')
    }
  }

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
          disabled={exportState === 'busy'}
          onClick={() => void exportPdf()}
        >
          {exportState === 'busy' ? 'Preparing…' : 'Download PDF'}
        </button>
        {exportState === 'failed' && <p role="alert">The PDF could not be created. Try again.</p>}
      </div>
    </main>
  )
}
