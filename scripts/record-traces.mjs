/**
 * Records a Performance trace of the same scenario in both versions (load, select a row, type a
 * character, wait), takes a screenshot of it in the Performance panel of Chrome DevTools and writes
 * the most expensive functions to docs/results/cpu-profile.json.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { launchChrome, sleep } from './browser.mjs'
import { ROOT, startServer } from './serve.mjs'

const CPU_SLOWDOWN = 2

async function recordTrace(variant) {
  const browser = await launchChrome()
  const server = await startServer(variant)
  const page = await browser.newPage()
  await page.emulateCPUThrottling(CPU_SLOWDOWN)
  const path = join(ROOT, `.measure/trace-${variant}.json`)
  await page.tracing.start({ path, screenshots: true })
  await page.goto(server.url)
  await page.waitForSelector('.table__body [role="row"]')
  await page.click('.table__body [aria-rowindex="4"] .cell:nth-child(4)')
  await page.type('input[type="search"]', 'a')
  await sleep(2500)
  await page.tracing.stop()
  await server.close()
  await browser.close()
  return path
}

/** Opens DevTools itself as a page and loads the trace the way its "Load profile" button does. */
async function screenshotTrace(path, output) {
  const browser = await launchChrome({
    defaultViewport: { width: 1440, height: 860, deviceScaleFactor: 2 },
  })
  const page = await browser.newPage()
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
  await page.goto('devtools://devtools/bundled/devtools_app.html')
  await sleep(1500)
  await page.evaluate(async () => {
    const { ViewManager } = await import('devtools://devtools/bundled/ui/legacy/legacy.js')
    await ViewManager.ViewManager.instance().showView('timeline')
  })
  const fileInput = await page.waitForSelector('>>> input[type=file]')
  await fileInput.uploadFile(path)
  await sleep(5000)
  // The first Escape closes the hint about keyboard shortcuts but also opens the console drawer,
  // the second one closes the drawer.
  for (let presses = 0; presses < 2; presses++) {
    await page.keyboard.press('Escape')
    await sleep(500)
  }
  await page.screenshot({ path: output })
  await browser.close()
}

/**
 * The functions of the bundle with the largest self time, as in the Bottom-up tab. The names in the
 * bundle are minified, so each function is shown with the beginning of its code.
 */
async function topFunctions(path, variant) {
  const assets = join(ROOT, 'dist', variant, 'assets')
  const bundle = (await readdir(assets)).find((name) => /^index-.*\.js$/.test(name))
  const lines = (await readFile(join(assets, bundle), 'utf8')).split('\n')

  const { traceEvents } = JSON.parse(await readFile(path, 'utf8'))
  const frames = new Map()
  const selfTime = new Map()
  for (const { name, args } of traceEvents) {
    if (name !== 'ProfileChunk') continue
    const { cpuProfile = {}, timeDeltas = [] } = args.data
    for (const { id, callFrame } of cpuProfile.nodes ?? []) frames.set(id, callFrame)
    cpuProfile.samples?.forEach((id, index) => {
      const { url, lineNumber, columnNumber } = frames.get(id)
      if (!url?.endsWith(bundle)) return
      const position = `${lineNumber}:${columnNumber}`
      selfTime.set(position, (selfTime.get(position) ?? 0) + timeDeltas[index])
    })
  }
  const total = [...selfTime.values()].reduce((sum, time) => sum + time, 0)
  const functions = [...selfTime]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([position, time]) => {
      const [line, column] = position.split(':').map(Number)
      return {
        selfMs: Math.round(time / 1000),
        sharePercent: Math.round((time / total) * 100),
        code: lines[line].slice(column, column + 90),
      }
    })
  return { totalMs: Math.round(total / 1000), functions }
}

const profiles = {}
await mkdir(join(ROOT, '.measure'), { recursive: true })
for (const variant of ['initial', 'optimized']) {
  const path = await recordTrace(variant)
  await screenshotTrace(path, join(ROOT, `docs/screenshots/performance-${variant}.png`))
  profiles[variant] = await topFunctions(path, variant)
  console.log(variant, profiles[variant])
}
await writeFile(
  join(ROOT, 'docs/results/cpu-profile.json'),
  `${JSON.stringify(profiles, null, 2)}\n`,
)
