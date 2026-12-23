import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from '../optimized/src/App'
import * as format from '../optimized/src/lib/format'

// Every rendered CallRow calls formatNumber once, for its token count.
vi.mock('../optimized/src/lib/format', { spy: true })

beforeEach(() => window.history.replaceState(null, '', '/?rows=200'))
afterEach(() => vi.useRealTimers())

const renderApp = async () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  await screen.findByRole('table')
  vi.mocked(format.formatNumber).mockClear()
}

it('renders one row again when its flag changes', async () => {
  await renderApp()
  await userEvent.click(screen.getAllByRole('button', { name: /^Flag/ })[0]!)
  expect(format.formatNumber).toHaveBeenCalledTimes(1)
})

it('renders two rows again when the selection moves', async () => {
  await renderApp()
  const rows = screen.getAllByRole('row').slice(1)
  await userEvent.click(rows[0]!)
  expect(format.formatNumber).toHaveBeenCalledTimes(1)
  await userEvent.click(rows[1]!)
  expect(format.formatNumber).toHaveBeenCalledTimes(3)
})

it('renders no rows when the clock ticks', async () => {
  await renderApp()
  await expect(screen.findByText('Updated 1 s ago', {}, { timeout: 3000 })).resolves.toBeVisible()
  expect(format.formatNumber).not.toHaveBeenCalled()
})
