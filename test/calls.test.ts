import { describe, expect, it } from 'vitest'
import { generateToolCalls } from '@shared/data/generate'
import { DEFAULT_FILTERS, type CallFilters, type SortKey } from '@shared/data/types'
import * as initial from '../initial/src/lib/calls'
import * as initialFormat from '../initial/src/lib/format'
import * as optimized from '../optimized/src/lib/calls'
import * as optimizedFormat from '../optimized/src/lib/format'

const calls = generateToolCalls(2000)

describe('generateToolCalls', () => {
  it('is deterministic, so both versions work with the same data', () => {
    expect(generateToolCalls(2000)).toEqual(calls)
    expect(new Set(calls.map((call) => call.id)).size).toBe(2000)
  })
})

/** The optimized functions must return exactly what the initial ones return. */
describe('optimized calculations match the initial version', () => {
  it.each<Partial<CallFilters>>([
    {},
    { query: ' Aliya ' },
    { query: 'submit_app', verdict: 'block' },
    { procedure: 'retake', model: 'Model B' },
    { query: 'no such call' },
  ])('filterCalls and getStats %o', (patch) => {
    const filters = { ...DEFAULT_FILTERS, ...patch }
    const expected = initial.filterCalls(calls, filters)
    const actual = optimized.filterCalls(calls, filters)
    expect(actual).toEqual(expected)
    expect(optimized.getStats(actual)).toEqual(initial.getStats(expected))
  })

  it.each<SortKey>(['at', 'student', 'procedure', 'tool', 'verdict', 'latencyMs', 'tokens'])(
    'sortCalls by %s',
    (key) => {
      for (const direction of ['asc', 'desc'] as const) {
        const ids = (list: typeof calls) => list.map((call) => call.id)
        expect(ids(optimized.sortCalls(calls, { key, direction }))).toEqual(
          ids(initial.sortCalls(calls, { key, direction })),
        )
      }
    },
  )

  it('groupByDay and summarizeBy', () => {
    expect(optimized.groupByDay(calls)).toEqual(initial.groupByDay(calls))
    expect(optimized.summarizeBy(calls, 'tool')).toEqual(initial.summarizeBy(calls, 'tool'))
    expect(optimized.summarizeBy(calls, 'model')).toEqual(initial.summarizeBy(calls, 'model'))
  })

  it('formatTime and formatNumber', () => {
    for (const { at, tokens } of calls.slice(0, 50)) {
      expect(optimizedFormat.formatTime(at)).toBe(initialFormat.formatTime(at))
      expect(optimizedFormat.formatNumber(tokens)).toBe(initialFormat.formatNumber(tokens))
    }
  })
})
