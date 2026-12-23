/**
 * Static server for the production builds: gzip and a fallback to index.html, like a real host.
 * `npm run preview` serves both versions; the measurement scripts import `startServer`.
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
}

/** Serves `dist/<variant>`; `mounts` adds other folders, e.g. { '/__devtools/': '<folder>' }. */
export async function startServer(variant, { port = 0, mounts = {} } = {}) {
  const base = join(ROOT, 'dist', variant)
  const cache = new Map()

  async function load(pathname) {
    const mount = Object.keys(mounts).find((prefix) => pathname.startsWith(prefix))
    const folder = mount ? mounts[mount] : base
    const relative = normalize(mount ? pathname.slice(mount.length) : pathname.slice(1))
    if (relative.startsWith('..')) return null
    const file = extname(relative) ? relative : 'index.html'
    try {
      const body = gzipSync(await readFile(join(folder, file)))
      return { body, type: TYPES[extname(file)] ?? 'application/octet-stream' }
    } catch {
      return null
    }
  }

  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost')
    if (!cache.has(pathname)) cache.set(pathname, await load(pathname))
    const entry = cache.get(pathname)
    if (!entry) return response.writeHead(404).end()
    response.writeHead(200, {
      'content-type': entry.type,
      'content-encoding': 'gzip',
      'content-length': entry.body.length,
      'cache-control': pathname.includes('/assets/') ? 'public, max-age=31536000' : 'no-cache',
    })
    response.end(entry.body)
  })
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve))
  return {
    url: `http://localhost:${server.address().port}`,
    close: () => {
      server.closeAllConnections()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [variant, port] of [
    ['initial', 4181],
    ['optimized', 4182],
  ]) {
    const { url } = await startServer(variant, { port })
    console.log(`${variant}: ${url}`)
  }
}
