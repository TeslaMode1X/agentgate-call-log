/**
 * Profiles both versions with React DevTools: counts which components render on each interaction
 * and takes screenshots of the Profiler. Needs the `profiling` builds (see measure-all.mjs).
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { launchChrome, sleep } from './browser.mjs'
import { ROOT, startServer } from './serve.mjs'

const row = (index, cell) => `.table__body [aria-rowindex="${index}"] ${cell}`
const selectRow = (app) => app.click(row(4, '.cell:nth-child(4)'))
const sortBy = (label) => `xpath/.//button[contains(@class, "sort")][starts-with(., "${label}")]`

/** `source`: the component whose state the action changes; it identifies the right commit. */
const ACTIONS = {
  'Select a row': { source: 'CallLogPage', run: selectRow },
  'Flag a row': { source: 'App', run: (app) => app.click(row(5, '.flag')) },
  'Type one character': {
    source: 'CallLogPage',
    run: (app) => app.type('input[type="search"]', 'a'),
  },
  'Sort by latency': { source: 'CallLogPage', run: (app) => app.click(sortBy('Latency')) },
  'Clock tick, no user action': { source: null, run: () => sleep(1100) },
}

/** Reads the recorded commits from the store behind the DevTools panel; DOM elements are left out. */
function readCommits() {
  const store = window.devtoolsStore
  const roots = [...store.profilerStore.profilingData.dataForRoots.values()]
  return roots.flatMap(({ commitData, snapshots }) =>
    commitData.map(({ duration, fiberActualDurations, updaters }) => {
      const rendered = {}
      for (const id of fiberActualDurations.keys()) {
        const { displayName, parentID } = store.getElementByID(id) ?? snapshots.get(id) ?? {}
        // react-window wraps the row in memo with a comparison function; DevTools then lists the
        // wrapper and the component under the same name, so the inner one is skipped.
        const isInnerOfMemo =
          parentID && store.getElementByID(parentID)?.displayName === displayName
        if (!/^[A-Z]/.test(displayName) || isInnerOfMemo) continue
        rendered[displayName] = (rendered[displayName] ?? 0) + 1
      }
      return { duration, rendered, updaters: (updaters ?? []).map((item) => item.displayName) }
    }),
  )
}

async function record(page, app, action) {
  const profiler = (method) =>
    page.evaluate((name) => window.devtoolsStore.profilerStore[name](), method)
  await profiler('startProfiling')
  await page.waitForFunction(() => window.devtoolsStore.profilerStore._isBackendProfiling)
  await action(app)
  await sleep(700)
  await profiler('stopProfiling')
  await page.waitForFunction(() => window.devtoolsStore.profilerStore.profilingData)
  return page.evaluate(readCommits)
}

/** Finds the first element of the DevTools panel whose own text starts with `label`. */
async function findLabel(page, label) {
  const handle = await page.waitForFunction(
    (text) => {
      const elements = document.querySelectorAll('#devtools span, #devtools div, #devtools text')
      return [...elements].find(
        (item) => !item.children.length && item.textContent.startsWith(text),
      )
    },
    {},
    label,
  )
  const box = await handle.boundingBox()
  return { x: box.x + 10, y: box.y + box.height / 2 }
}

async function profile(variant) {
  const browser = await launchChrome({
    defaultViewport: { width: 1440, height: 1240, deviceScaleFactor: 2 },
  })
  const server = await startServer(`${variant}-profiling`, {
    mounts: { '/__devtools/': join(ROOT, 'dist/devtools-panel') },
  })
  const page = await browser.newPage()
  await page.goto(`${server.url}/__devtools/index.html`)
  const app = await (await page.waitForSelector('#app')).contentFrame()
  await app.waitForSelector('.table__body [role="row"]')
  await page.waitForFunction(() => window.devtoolsStore?.roots.length > 0)
  await sleep(500)

  const interactions = {}
  for (const [name, { source, run }] of Object.entries(ACTIONS)) {
    const commits = await record(page, app, run)
    const commit = commits.find(({ updaters }) => !source || updaters.includes(source))
    if (!commit) throw new Error(`${variant}, ${name}: no commit from ${source}`)
    interactions[name] = {
      updatedBy: commit.updaters,
      renderMs: Math.round(commit.duration * 10) / 10,
      components: Object.values(commit.rendered).reduce((sum, count) => sum + count, 0),
      rendered: commit.rendered,
    }
    console.log(variant, name, JSON.stringify(interactions[name]))
  }

  await record(page, app, selectRow)
  await sleep(500)
  if (variant === 'initial') {
    // The flame graph has no room for 5,000 rows; the ranked chart lists them one by one.
    const ranked = await findLabel(page, 'Ranked')
    await page.mouse.click(ranked.x, ranked.y)
    await sleep(1500)
  }
  const panel = await page.$('#devtools')
  await panel.screenshot({ path: join(ROOT, `docs/screenshots/profiler-${variant}.png`) })
  await server.close()
  await browser.close()
  return interactions
}

// The versions may run at the same time: the number of renders does not depend on the CPU load.
await mkdir(join(ROOT, 'docs/screenshots'), { recursive: true })
const [initial, optimized] = await Promise.all(['initial', 'optimized'].map(profile))
await writeFile(
  join(ROOT, 'docs/results/react-profiler.json'),
  `${JSON.stringify({ initial, optimized }, null, 2)}\n`,
)
