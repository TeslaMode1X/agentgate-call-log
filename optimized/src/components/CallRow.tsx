import { memo } from 'react'
import { LAYER_LABELS, PROCEDURE_LABELS, VERDICT_LABELS } from '@shared/data/labels'
import type { ToolCall } from '@shared/data/types'
import { formatNumber, formatTime } from '../lib/format'

interface Props {
  rowIndex: number
  call: ToolCall
  isFlagged: boolean
  isSelected: boolean
  /** Both callbacks take the id, so all rows share one stable reference. */
  onSelect: (id: string) => void
  onToggleFlag: (id: string) => void
}

export const CallRow = memo(function CallRow({
  rowIndex,
  call,
  isFlagged,
  isSelected,
  onSelect,
  onToggleFlag,
}: Props) {
  return (
    <div
      className={isSelected ? 'table__row table__row--selected' : 'table__row'}
      role="row"
      aria-rowindex={rowIndex}
      onClick={() => onSelect(call.id)}
    >
      <span className="cell" role="cell">
        <button
          type="button"
          className={isFlagged ? 'flag flag--on' : 'flag'}
          aria-label={`Flag ${call.id}`}
          aria-pressed={isFlagged}
          onClick={(event) => {
            event.stopPropagation()
            onToggleFlag(call.id)
          }}
        >
          {isFlagged ? '★' : '☆'}
        </button>
      </span>
      <span className="cell cell--code" role="cell">
        {call.id}
      </span>
      <span className="cell" role="cell">
        {formatTime(call.at)}
      </span>
      <span className="cell" role="cell">
        {call.student}
      </span>
      <span className="cell" role="cell">
        {PROCEDURE_LABELS[call.procedure]}
      </span>
      <span className="cell cell--code" role="cell">
        {call.tool}
      </span>
      <span className="cell" role="cell">
        {call.lang.toUpperCase()}
      </span>
      <span className="cell" role="cell">
        {call.model}
      </span>
      <span className="cell" role="cell">
        <span className={`badge badge--${call.verdict}`}>{VERDICT_LABELS[call.verdict]}</span>
      </span>
      <span className="cell" role="cell">
        {call.layer ? LAYER_LABELS[call.layer] : '—'}
      </span>
      <span className="cell cell--numeric" role="cell">
        {call.latencyMs} ms
      </span>
      <span className="cell cell--numeric" role="cell">
        {formatNumber(call.tokens)}
      </span>
    </div>
  )
})
