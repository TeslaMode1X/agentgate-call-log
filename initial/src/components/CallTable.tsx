import { COLUMNS } from '@shared/data/labels'
import type { CallSort, SortKey, ToolCall } from '@shared/data/types'
import { CallRow } from './CallRow'

interface Props {
  calls: ToolCall[]
  flaggedIds: string[]
  selectedId: string | null
  sort: CallSort
  onSort: (key: SortKey) => void
  onSelect: (id: string) => void
  onToggleFlag: (id: string) => void
}

export function CallTable({
  calls,
  flaggedIds,
  selectedId,
  sort,
  onSort,
  onSelect,
  onToggleFlag,
}: Props) {
  return (
    <div className="table" role="table" aria-label="Agent calls" aria-rowcount={calls.length + 1}>
      <div className="table__head" role="rowgroup">
        <div className="table__row table__row--head" role="row" aria-rowindex={1}>
          {COLUMNS.map(({ label, sortKey, numeric }) => (
            <span
              key={label}
              className={numeric ? 'cell cell--numeric' : 'cell'}
              role="columnheader"
              aria-sort={
                sortKey === sort.key
                  ? sort.direction === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : undefined
              }
            >
              {sortKey ? (
                <button type="button" className="sort" onClick={() => onSort(sortKey)}>
                  {label}
                  {sortKey === sort.key && (sort.direction === 'asc' ? ' ↑' : ' ↓')}
                </button>
              ) : (
                label
              )}
            </span>
          ))}
        </div>
      </div>
      <div className="table__body" role="rowgroup">
        {calls.map((call, index) => (
          <CallRow
            key={call.id}
            rowIndex={index + 2}
            call={call}
            isFlagged={flaggedIds.includes(call.id)}
            isSelected={call.id === selectedId}
            onSelect={() => onSelect(call.id)}
            onToggleFlag={() => onToggleFlag(call.id)}
          />
        ))}
      </div>
    </div>
  )
}
