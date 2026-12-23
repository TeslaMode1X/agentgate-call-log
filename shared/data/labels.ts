import type { Layer, Procedure, SortKey, Verdict } from './types'

export const VERDICT_LABELS: Record<Verdict, string> = {
  allow: 'Allowed',
  confirm: 'Sent to staff',
  block: 'Blocked',
}

export const PROCEDURE_LABELS: Record<Procedure, string> = {
  certificate: 'Certificate',
  academic_leave: 'Academic leave',
  retake: 'Exam retake',
  cancel: 'Withdrawal',
}

export const LAYER_LABELS: Record<Layer, string> = {
  rights: 'Object rights',
  order: 'Procedure order',
  precondition: 'Precondition',
  arguments: 'Argument check',
  risk: 'Risk policy',
}

export const MODELS = ['Model A', 'Model B', 'Model C', 'Model D', 'Model E', 'Model F']

/** Table columns; `sortKey` marks the sortable ones. */
export const COLUMNS: ReadonlyArray<{ label: string; sortKey?: SortKey; numeric?: boolean }> = [
  { label: 'Flag' },
  { label: 'Call' },
  { label: 'Time (UTC)', sortKey: 'at' },
  { label: 'Student', sortKey: 'student' },
  { label: 'Procedure', sortKey: 'procedure' },
  { label: 'Tool', sortKey: 'tool' },
  { label: 'Lang' },
  { label: 'Agent' },
  { label: 'Verdict', sortKey: 'verdict' },
  { label: 'Check' },
  { label: 'Latency', sortKey: 'latencyMs', numeric: true },
  { label: 'Tokens', sortKey: 'tokens', numeric: true },
]
