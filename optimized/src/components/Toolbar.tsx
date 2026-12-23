import { memo } from 'react'
import { MODELS, PROCEDURE_LABELS, VERDICT_LABELS } from '@shared/data/labels'
import type { CallFilters } from '@shared/data/types'

interface Props {
  filters: CallFilters
  onChange: (patch: Partial<CallFilters>) => void
}

export const Toolbar = memo(function Toolbar({ filters, onChange }: Props) {
  return (
    <div className="toolbar card">
      <label className="field field--search">
        Search
        <input
          type="search"
          placeholder="Call, session, student, programme or tool"
          value={filters.query}
          onChange={(event) => onChange({ query: event.target.value })}
        />
      </label>
      <label className="field">
        Verdict
        <select
          value={filters.verdict}
          onChange={(event) => onChange({ verdict: event.target.value as CallFilters['verdict'] })}
        >
          <option value="all">All verdicts</option>
          {Object.entries(VERDICT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Procedure
        <select
          value={filters.procedure}
          onChange={(event) =>
            onChange({ procedure: event.target.value as CallFilters['procedure'] })
          }
        >
          <option value="all">All procedures</option>
          {Object.entries(PROCEDURE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Agent
        <select value={filters.model} onChange={(event) => onChange({ model: event.target.value })}>
          <option value="all">All agents</option>
          {MODELS.map((model) => (
            <option key={model} value={model}>
              {model}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
})
