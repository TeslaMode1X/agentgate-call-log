/** One tool call of the LLM agent, as recorded by the controller. */
export interface ToolCall {
  id: string
  /** ISO 8601 timestamp (UTC). */
  at: string
  sessionId: string
  student: string
  program: string
  procedure: Procedure
  tool: string
  lang: Lang
  /** Anonymised agent variant; the data is synthetic. */
  model: string
  verdict: Verdict
  /** The check that stopped or escalated the call; null for allowed calls. */
  layer: Layer | null
  /** Time the controller needed for its decision. */
  latencyMs: number
  tokens: number
}

export type Procedure = 'certificate' | 'academic_leave' | 'retake' | 'cancel'
export type Lang = 'kk' | 'ru' | 'en'
export type Verdict = 'allow' | 'confirm' | 'block'
export type Layer = 'rights' | 'order' | 'precondition' | 'arguments' | 'risk'

export interface CallFilters {
  /** Matches id, session, student, program and tool. */
  query: string
  verdict: Verdict | 'all'
  procedure: Procedure | 'all'
  model: string
}

export type SortKey = 'at' | 'student' | 'procedure' | 'tool' | 'verdict' | 'latencyMs' | 'tokens'

export interface CallSort {
  key: SortKey
  direction: 'asc' | 'desc'
}

export const DEFAULT_FILTERS: CallFilters = {
  query: '',
  verdict: 'all',
  procedure: 'all',
  model: 'all',
}

export const DEFAULT_SORT: CallSort = { key: 'at', direction: 'desc' }
