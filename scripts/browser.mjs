/** Launches Chrome for the measurements. Set CHROME_PATH to use another Chrome or Chromium. */
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'

/** The start page of every measurement: a 1440x900 window. */
export const VIEWPORT = { width: 1440, height: 900 }

export function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const cache = join(homedir(), '.cache/puppeteer/chrome')
  for (const version of existsSync(cache) ? readdirSync(cache).sort().reverse() : []) {
    const path = join(
      cache,
      version,
      'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
    )
    if (existsSync(path)) return path
  }
  throw new Error(
    'Chrome not found: set CHROME_PATH or run `npx @puppeteer/browsers install chrome`',
  )
}

export const launchChrome = (options = {}) =>
  puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    defaultViewport: VIEWPORT,
    ...options,
  })

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/**
 * Runs in the page before the app: `window.__tableShownAt` becomes the time when the first rows of
 * the table are painted. A message sent in the next frame arrives right after that frame.
 */
export function markTableShown() {
  const watcher = new MutationObserver(() => {
    if (!document.querySelector('.table__body [role="row"]')) return
    watcher.disconnect()
    requestAnimationFrame(() => {
      const channel = new MessageChannel()
      channel.port1.onmessage = () => (window.__tableShownAt = performance.now())
      channel.port2.postMessage(null)
    })
  })
  watcher.observe(document, { childList: true, subtree: true })
}
