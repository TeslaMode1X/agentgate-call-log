// Creating an Intl formatter is expensive, so each one is created once and reused.
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})
const numberFormat = new Intl.NumberFormat('en-US')

export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso))
}

export function formatNumber(value: number): string {
  return numberFormat.format(value)
}

export function formatPercent(part: number, total: number): string {
  return total === 0 ? '—' : `${((part / total) * 100).toFixed(1)}%`
}
