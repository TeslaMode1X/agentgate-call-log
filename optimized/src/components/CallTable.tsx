import { memo } from 'react'
import { List, type RowComponentProps } from 'react-window'
import { COLUMNS } from '@shared/data/labels'
import type { CallSort, SortKey, ToolCall } from '@shared/data/types'
import { CallRow } from './CallRow'

interface Props {
  calls: ToolCall[]
  flaggedIds: ReadonlySet<string>
  selectedId: string | null
  sort: CallSort
  onSort: (key: SortKey) => void
  onSelect: (id: string) => void
  onToggleFlag: (id: string) => void
}

const BODY_HEIGHT = 500
const ROW_HEIGHT = 36

type RowData = Pick<Props, 'calls' | 'flaggedIds' | 'selectedId' | 'onSelect' | 'onToggleFlag'>

const getRowKey = (index: number, { calls }: RowData) => calls[index]!.id

/**
 * Positions one row and picks its props out of the shared data. It renders for every visible row
 * when a flag or the selection changes; the memoized CallRow then skips the rows that did not.
 */
function VirtualRow({
  index,
  style,
  calls,
  flaggedIds,
  selectedId,
  ...callbacks
}: RowComponentProps<RowData>) {
  const call = calls[index]!
  return (
    <div style={style} role="presentation">
      <CallRow
        rowIndex={index + 2}
        call={call}
        isFlagged={flaggedIds.has(call.id)}
        isSelected={call.id === selectedId}
        onSelect={callbacks.onSelect}
        onToggleFlag={callbacks.onToggleFlag}
      />
    </div>
  )
}

export const CallTable = memo(function CallTable({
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
      <List
        className="table__body"
        role="rowgroup"
        defaultHeight={BODY_HEIGHT}
        rowComponent={VirtualRow}
        rowCount={calls.length}
        rowHeight={ROW_HEIGHT}
        rowKey={getRowKey}
        rowProps={{ calls, flaggedIds, selectedId, onSelect, onToggleFlag }}
      />
    </div>
  )
})
