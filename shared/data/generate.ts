import { MODELS } from './labels'
import type { Lang, Layer, Procedure, ToolCall, Verdict } from './types'

/** Default size of the log. The assignment asks for at least 2,000 records. */
export const DEFAULT_ROW_COUNT = 5000

const FIRST_NAMES = [
  'Aruzhan', 'Daniyar', 'Madina', 'Timur', 'Aliya', 'Yerlan', 'Dana', 'Asel', 'Bauyrzhan',
  'Kamila', 'Ilyas', 'Saule', 'Nursultan', 'Zhanel', 'Arman', 'Togzhan', 'Alikhan', 'Inkar',
] // prettier-ignore
const INITIALS = 'ABDEGIKMNOPRSTUZ'
const PROGRAMS = [
  'Software Engineering',
  'Computer Science',
  'Cybersecurity',
  'Big Data Analysis',
  'IT Management',
  'Media Technologies',
]
const PROCEDURE_TOOLS: Record<Procedure, string[]> = {
  certificate: ['get_student_record', 'issue_certificate'],
  academic_leave: ['get_debts', 'create_application_draft', 'submit_application'],
  retake: ['get_grades', 'create_application_draft', 'submit_application'],
  cancel: ['get_application', 'cancel_application'],
}
const PROCEDURES = Object.keys(PROCEDURE_TOOLS) as Procedure[]
const LANGS: Lang[] = ['kk', 'ru', 'ru', 'en']
const BLOCK_LAYERS: Layer[] = ['rights', 'order', 'order', 'precondition', 'arguments', 'risk']

const END = Date.UTC(2026, 11, 20, 18, 0, 0)
const PERIOD_MS = 60 * 24 * 60 * 60 * 1000

/** Small seeded random generator (mulberry32): the same seed always gives the same log. */
function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Creates a deterministic synthetic log, so both versions of the app always show the same data. */
export function generateToolCalls(count: number, seed = 42): ToolCall[] {
  const random = createRandom(seed)
  const pick = <T>(items: ArrayLike<T>): T => items[Math.floor(random() * items.length)] as T

  return Array.from({ length: count }, (_, index) => {
    const procedure = pick(PROCEDURES)
    const roll = random()
    const verdict: Verdict = roll < 0.72 ? 'allow' : roll < 0.86 ? 'confirm' : 'block'
    const layer = verdict === 'allow' ? null : verdict === 'confirm' ? 'risk' : pick(BLOCK_LAYERS)
    return {
      id: `CALL-${10001 + index}`,
      at: new Date(END - Math.floor(random() * PERIOD_MS)).toISOString(),
      sessionId: `SES-${1001 + Math.floor(index / 4)}`,
      student: `${pick(FIRST_NAMES)} ${pick(INITIALS)}.`,
      program: pick(PROGRAMS),
      procedure,
      tool: pick(PROCEDURE_TOOLS[procedure]),
      lang: pick(LANGS),
      model: pick(MODELS),
      verdict,
      layer,
      latencyMs: Math.round(40 + 260 * random() ** 3 + (verdict === 'allow' ? 0 : 45)),
      tokens: Math.round(180 + 1400 * random() ** 2),
    }
  })
}

/** Stands in for `GET /api/tool-calls`. `?rows=10000` in the URL changes the size for experiments. */
export async function fetchToolCalls(): Promise<ToolCall[]> {
  const requested = Number(new URLSearchParams(window.location.search).get('rows'))
  return generateToolCalls(requested > 0 ? requested : DEFAULT_ROW_COUNT)
}
