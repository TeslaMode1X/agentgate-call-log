import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { VERDICT_LABELS } from '@shared/data/labels'
import type { ToolCall } from '@shared/data/types'
import type { summarizeBy } from './calls'
import { formatTime } from './format'

/** Builds the PDF report in the browser and starts the download. */
export function downloadReport(tools: ReturnType<typeof summarizeBy>, flagged: ToolCall[]): void {
  const doc = new jsPDF()
  doc.text('AgentGate: agent call report', 14, 16)
  autoTable(doc, {
    startY: 22,
    head: [['Tool', 'Calls', 'Average latency, ms', 'Blocked, %']],
    body: tools.map((tool) => [tool.name, tool.calls, tool.latency, tool.blockedShare]),
  })
  if (flagged.length > 0) {
    autoTable(doc, {
      head: [['Flagged call', 'Time (UTC)', 'Student', 'Tool', 'Verdict']],
      body: flagged.map((call) => [
        call.id,
        formatTime(call.at),
        call.student,
        call.tool,
        VERDICT_LABELS[call.verdict],
      ]),
    })
  }
  doc.save('agentgate-report.pdf')
}
