/**
 * Ablation experiment: takes the place of `react-window` and renders every row.
 * Like the real List, it memoizes the row component and keys rows by `rowKey`.
 */
import { memo, useMemo, type ComponentType } from 'react'
import type { ListProps, RowComponentProps } from 'react-window'

export type { RowComponentProps }

export function List<RowProps extends object>(props: ListProps<RowProps>) {
  const { className, role, rowCount, rowHeight, rowKey, rowProps } = props
  const Row = useMemo(
    () => memo(props.rowComponent as ComponentType<Record<string, unknown>>),
    [props.rowComponent],
  )
  const style = useMemo(() => ({ height: Number(rowHeight) }), [rowHeight])
  return (
    <div className={className} role={role}>
      {Array.from({ length: rowCount }, (_, index) => (
        <Row
          key={rowKey?.(index, rowProps as RowProps)}
          index={index}
          style={style}
          {...rowProps}
        />
      ))}
    </div>
  )
}
