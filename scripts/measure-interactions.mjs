/**
 * Measures how the call log responds to a user, on production builds in Chrome with a 2x CPU
 * slowdown (an ordinary office computer; at 4x the initial version never becomes idle). An
 * interaction is timed like the INP metric: from the time stamp of the input event to the next
 * painted frame, so waiting for a busy main thread counts too.
 *
 * Usage: node scripts/measure-interactions.mjs main|ablation|scaling
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { launchChrome, markTableShown, median, sleep } from './browser.mjs'
import { ROOT, startServer } from './serve.mjs'

const CPU_SLOWDOWN = 2
const IDLE_MS = 3000

const EXPERIMENTS = {
  // Before and after: more runs, because these numbers go into the comparison table.
  main: { runs: Number(process.env.RUNS ?? 5), cases: [['initial', 5000], ['optimized', 5000]] }, // prettier-ignore
  // One technique removed from the optimized version at a time.
  ablation: {
    runs: 3,
    cases: [
      ['optimized', 5000],
      ['optimized-no-memo', 5000],
      ['optimized-no-virtualization', 5000],
      ['optimized-no-memo-no-virtualization', 5000],
      ['optimized-no-shared-formatters', 5000],
    ],
  },
  // The 5,000-row point of the chart comes from `main`.
  scaling: {
    runs: 3,
    cases: [1000, 2000].flatMap((rows) => [
      ['initial', rows],
      ['optimized', rows],
    ]),
  },
}

/** Runs in the page before the app: collects interaction timings and long tasks. */
function installObservers() {
  /** Calls back in the first task after the next frame, when that frame has been painted. */
  const afterPaint = (callback) =>
    requestAnimationFrame(() => {
      const channel = new MessageChannel()
      channel.port1.onmessage = callback
      channel.port2.postMessage(null)
    })

  for (const type of ['click', 'keydown']) {
    const onInput = ({ timeStamp }) =>
      afterPaint(() => (window.__interaction = performance.now() - timeStamp))
    addEventListener(type, onInput, { capture: true })
  }

  window.__longTasks = []
  new PerformanceObserver((list) => {
    for (const { startTime, duration } of list.getEntries()) {
      window.__longTasks.push({ startTime, duration })
    }
  }).observe({ type: 'longtask', buffered: true })
}

async function measure(browser, url, rows) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const client = await page.createCDPSession()
  await client.send('Performance.enable')
  await page.evaluateOnNewDocument(installObservers)
  await page.evaluateOnNewDocument(markTableShown)
  await page.emulateCPUThrottling(CPU_SLOWDOWN)

  const metric = async (name) => {
    const { metrics } = await client.send('Performance.getMetrics')
    return metrics.find((item) => item.name === name).value
  }
  /** Two frames later everything caused by the last input is on the screen. */
  const settle = async () => {
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    )
    await sleep(50)
  }
  const interaction = async (action) => {
    await page.evaluate(() => (window.__interaction = null))
    await action()
    const handle = await page.waitForFunction(() => window.__interaction)
    const duration = await handle.jsonValue()
    await settle()
    return duration
  }

  await page.goto(`${url}/?rows=${rows}`)
  await page.waitForFunction(() => window.__tableShownAt)
  await settle()
  const result = {}
  result.tableShown = await page.evaluate(() => window.__tableShownAt)
  result.blocking = await page.evaluate(() =>
    window.__longTasks
      .filter(({ startTime }) => startTime < window.__tableShownAt)
      .reduce((sum, { duration }) => sum + duration - 50, 0),
  )
  result.domNodes = await page.evaluate(() => document.querySelectorAll('*').length)

  // The clock ticks and nobody touches the page.
  const busyBefore = await metric('TaskDuration')
  await sleep(IDLE_MS)
  result.idleCpu = (((await metric('TaskDuration')) - busyBefore) / (IDLE_MS / 1000)) * 100

  const row = (index) => `.table__body [aria-rowindex="${index}"] .cell:nth-child(4)`
  result.select = await interaction(() => page.click(row(4)))
  result.flag = await interaction(() => page.click('.table__body [aria-rowindex="5"] .flag'))
  const sortByLatency = 'xpath/.//button[contains(@class, "sort")][starts-with(., "Latency")]'
  result.sort = await interaction(() => page.click(sortByLatency))

  await page.focus('input[type="search"]')
  const keys = []
  for (const key of 'ali') keys.push(await interaction(() => page.keyboard.press(key)))
  result.typing = median(keys)
  await page.click('input[type="search"]', { count: 3 })
  await page.keyboard.press('Backspace')
  await settle()

  // One second of wheel scrolling, measured by the gaps between frames.
  const box = await (await page.$('.table__body')).boundingBox()
  await page.mouse.move(box.x + 200, box.y + 200)
  await page.evaluate(() => {
    window.__frames = []
    const tick = (time) => {
      window.__frames.push(time)
      window.__raf = requestAnimationFrame(tick)
    }
    window.__raf = requestAnimationFrame(tick)
  })
  for (let i = 0; i < 30; i += 1) {
    await page.mouse.wheel({ deltaY: 240 })
    await sleep(16)
  }
  const gaps = await page.evaluate(() => {
    cancelAnimationFrame(window.__raf)
    return window.__frames.slice(1).map((time, index) => time - window.__frames[index])
  })
  result.scrollWorstFrame = Math.max(...gaps)

  await client.send('HeapProfiler.collectGarbage')
  result.heapMb = (await metric('JSHeapUsedSize')) / 1024 / 1024
  await context.close()
  return result
}

const name = process.argv[2] ?? 'main'
const { runs, cases } = EXPERIMENTS[name]
const browser = await launchChrome()
const report = {
  experiment: name,
  chrome: await browser.version(),
  cpuSlowdown: CPU_SLOWDOWN,
  runs,
  results: [],
}
for (const [variant, rows] of cases) {
  const server = await startServer(variant)
  const samples = []
  for (let run = 0; run < runs; run += 1) samples.push(await measure(browser, server.url, rows))
  await server.close()
  const metrics = Object.fromEntries(
    Object.keys(samples[0]).map((key) => {
      const values = samples.map((sample) => Math.round(sample[key] * 10) / 10)
      return [key, { median: median(values), min: Math.min(...values), max: Math.max(...values) }]
    }),
  )
  report.results.push({ variant, rows, metrics })
  console.log(
    variant,
    rows,
    Object.entries(metrics)
      .map(([k, v]) => `${k}=${v.median}`)
      .join(' '),
  )
}
await browser.close()
await mkdir(join(ROOT, 'docs/results'), { recursive: true })
await writeFile(join(ROOT, `docs/results/${name}.json`), `${JSON.stringify(report, null, 2)}\n`)
