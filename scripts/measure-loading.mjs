/**
 * Loading: Lighthouse (desktop preset), a real page load on a slow connection, the size of the
 * JavaScript of the start page and the part of it that is never executed.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import lighthouse, { desktopConfig } from 'lighthouse'
import { launchChrome, markTableShown, median, sleep } from './browser.mjs'
import { ROOT, startServer } from './serve.mjs'

const RUNS = 3
/** A 10 Mbit/s connection and a 2x slower CPU, applied to a real page load. */
const NETWORK = { download: (10 * 1e6) / 8, upload: (10 * 1e6) / 8, latency: 40 }
const CPU_SLOWDOWN = 2
const AUDITS = {
  firstContentfulPaint: 'first-contentful-paint',
  largestContentfulPaint: 'largest-contentful-paint',
  totalBlockingTime: 'total-blocking-time',
  speedIndex: 'speed-index',
}

async function runLighthouse(url) {
  const browser = await launchChrome({ defaultViewport: null })
  const result = await lighthouse(
    url,
    {
      port: Number(new URL(browser.wsEndpoint()).port),
      output: 'html',
      logLevel: 'error',
      onlyCategories: ['performance'],
      // The initial version never becomes idle, so Lighthouse would wait for its full 45 s limit.
      maxWaitForLoad: 12000,
    },
    desktopConfig,
  )
  await browser.close()
  return result
}

/**
 * Times of a real page load. Lighthouse estimates them by a simulation that does not count a module
 * script as render-blocking, so for a client-rendered page its paint times are too optimistic.
 */
async function measureLoad(url) {
  const browser = await launchChrome()
  const page = await browser.newPage()
  await page.emulateNetworkConditions(NETWORK)
  await page.emulateCPUThrottling(CPU_SLOWDOWN)
  await page.evaluateOnNewDocument(markTableShown)
  await page.goto(url)
  await page.waitForFunction(() => window.__tableShownAt)
  const times = await page.evaluate(() => ({
    firstPaint: performance.getEntriesByName('first-contentful-paint')[0].startTime,
    tableShown: window.__tableShownAt,
  }))
  await browser.close()
  return times
}

/** JavaScript of the start page: transferred bytes and unused code (the Coverage panel). */
async function measureScripts(url) {
  const browser = await launchChrome()
  const page = await browser.newPage()
  await page.coverage.startJSCoverage()
  await page.goto(url)
  await page.waitForSelector('.table__body [role="row"]')
  await sleep(1500)
  const coverage = await page.coverage.stopJSCoverage()
  const transferred = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .filter(({ name }) => name.endsWith('.js'))
      .reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0),
  )
  await browser.close()
  const total = coverage.reduce((sum, { text }) => sum + text.length, 0)
  const used = coverage.reduce(
    (sum, { ranges }) => sum + ranges.reduce((part, { start, end }) => part + end - start, 0),
    0,
  )
  return {
    files: coverage.length,
    gzipKb: Math.round(transferred / 1000),
    rawKb: Math.round(total / 1000),
    unusedKb: Math.round((total - used) / 1000),
  }
}

const report = {}
await mkdir(join(ROOT, '.measure'), { recursive: true })
for (const variant of ['initial', 'optimized']) {
  const server = await startServer(variant)
  const runs = []
  for (let run = 0; run < RUNS; run += 1) runs.push(await runLighthouse(server.url))
  const score = ({ lhr }) => lhr.categories.performance.score * 100
  const middle = median(runs.map(score))
  const typical = runs.find((run) => score(run) === middle)
  await writeFile(join(ROOT, `.measure/lighthouse-${variant}.html`), typical.report)
  const loads = []
  for (let run = 0; run < RUNS; run += 1) loads.push(await measureLoad(server.url))
  report[variant] = {
    realLoad: {
      firstPaint: Math.round(median(loads.map((load) => load.firstPaint))),
      tableShown: Math.round(median(loads.map((load) => load.tableShown))),
    },
    lighthouse: {
      version: typical.lhr.lighthouseVersion,
      runs: RUNS,
      score: Math.round(middle),
      ...Object.fromEntries(
        Object.entries(AUDITS).map(([key, id]) => [
          key,
          Math.round(median(runs.map(({ lhr }) => lhr.audits[id].numericValue))),
        ]),
      ),
    },
    startScripts: await measureScripts(server.url),
  }
  await server.close()
  console.log(variant, JSON.stringify(report[variant]))
}
await writeFile(join(ROOT, 'docs/results/loading.json'), `${JSON.stringify(report, null, 2)}\n`)
