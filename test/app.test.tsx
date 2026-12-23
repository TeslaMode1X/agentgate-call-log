import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { App as InitialApp } from '../initial/src/App'
import { App as OptimizedApp } from '../optimized/src/App'

const ROWS = 200

beforeEach(() => window.history.replaceState(null, '', `/?rows=${ROWS}`))

async function open(App: typeof InitialApp) {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  )
  return screen.findByRole('table', { name: 'Agent calls' })
}

const bodyRows = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .filter((row) => row.getAttribute('aria-rowindex') !== '1')

/** The same user-visible behaviour is expected from both versions. */
describe.each([
  ['initial', InitialApp],
  ['optimized', OptimizedApp],
])('%s version', (_name, App) => {
  it('searches, sorts, selects and flags', async () => {
    const user = userEvent.setup()
    const table = await open(App)
    expect(table).toHaveAttribute('aria-rowcount', String(ROWS + 1))

    await user.click(within(table).getByRole('button', { name: /^Tokens/ }))
    const tokens = bodyRows(table).map((row) =>
      Number(row.lastElementChild!.textContent!.replace(',', '')),
    )
    expect(tokens).toEqual(tokens.toSorted((a, b) => a - b))

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'CALL-10007')
    expect(bodyRows(table)).toHaveLength(1)

    await user.click(bodyRows(table)[0]!)
    expect(screen.getByRole('heading', { name: 'CALL-10007' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Flag CALL-10007' }))
    expect(screen.getByRole('button', { name: 'Flag CALL-10007' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('opens the report with the number of flagged calls', async () => {
    const user = userEvent.setup()
    const table = await open(App)
    await user.click(within(table).getAllByRole('button', { name: /^Flag/ })[0]!)
    await user.click(screen.getByRole('link', { name: 'Report' }))
    expect(await screen.findByText(/flagged in the log \(1\)/)).toBeInTheDocument()
  })
})

describe('number of rows in the DOM', () => {
  it('is the whole log in the initial version', async () => {
    expect(bodyRows(await open(InitialApp))).toHaveLength(ROWS)
  })

  it('is only the visible window in the optimized version', async () => {
    expect(bodyRows(await open(OptimizedApp)).length).toBeLessThan(30)
  })
})
