import { memo } from 'react'
import { LAYER_LABELS, PROCEDURE_LABELS, VERDICT_LABELS } from '@shared/data/labels'
import type { ToolCall } from '@shared/data/types'
import { formatTime } from '../lib/format'

interface Props {
  calls: ToolCall[]
  selectedId: string | null
}

export const CallDetails = memo(function CallDetails({ calls, selectedId }: Props) {
  const call = calls.find((item) => item.id === selectedId)
  if (!call) {
    return (
      <aside className="card details">
        <h2>Call details</h2>
        <p className="muted">Select a row to see the call and its session.</p>
      </aside>
    )
  }

  const sessionCalls = calls.filter((item) => item.sessionId === call.sessionId)
  return (
    <aside className="card details">
      <h2>{call.id}</h2>
      <dl>
        <dt>Time</dt>
        <dd>{formatTime(call.at)}</dd>
        <dt>Student</dt>
        <dd>{call.student}</dd>
        <dt>Programme</dt>
        <dd>{call.program}</dd>
        <dt>Procedure</dt>
        <dd>{PROCEDURE_LABELS[call.procedure]}</dd>
        <dt>Tool</dt>
        <dd>{call.tool}</dd>
        <dt>Verdict</dt>
        <dd>{VERDICT_LABELS[call.verdict]}</dd>
        <dt>Check</dt>
        <dd>{call.layer ? LAYER_LABELS[call.layer] : 'All checks passed'}</dd>
        <dt>Session</dt>
        <dd>
          {call.sessionId}, {sessionCalls.length} calls
        </dd>
      </dl>
    </aside>
  )
})
