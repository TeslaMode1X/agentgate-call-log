/** Screenshots for the documentation: the app, the Lighthouse reports and the bundle maps. */
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launchChrome, sleep } from './browser.mjs'
import { ROOT, startServer } from './serve.mjs'

const target = (name) => join(ROOT, `docs/screenshots/${name}.png`)

const browser = await launchChrome({
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 2 },
})
const page = await browser.newPage()
// Lighthouse reports follow the system theme; a light one is easier to print.
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])

const server = await startServer('optimized')
await page.goto(server.url)
await page.waitForSelector('.table__body [role="row"]')
await page.click('.table__body [aria-rowindex="4"] .cell:nth-child(4)')
await page.click('.table__body [aria-rowindex="6"] .flag')
await sleep(300)
await page.screenshot({ path: target('app-log') })
await page.click('a[href="/analytics"]')
await sleep(1000)
await page.screenshot({ path: target('app-analytics') })
await server.close()

for (const variant of ['initial', 'optimized']) {
  await page.setViewport({ width: 1000, height: 700, deviceScaleFactor: 2 })
  await page.goto(pathToFileURL(join(ROOT, `.measure/lighthouse-${variant}.html`)).href)
  await sleep(1000)
  await page.screenshot({ path: target(`lighthouse-${variant}`) })

  await page.setViewport({ width: 1440, height: 760, deviceScaleFactor: 2 })
  await page.goto(pathToFileURL(join(ROOT, `.measure/bundle-${variant}.html`)).href)
  await sleep(1000)
  await page.screenshot({ path: target(`bundle-${variant}`) })
}
await browser.close()
