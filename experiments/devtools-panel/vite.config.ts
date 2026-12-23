import { defineConfig } from 'vite'

/** Served next to a profiling build, so that both are on the same origin. */
export default defineConfig({
  base: '/__devtools/',
  build: { outDir: '../../dist/devtools-panel', emptyOutDir: true, chunkSizeWarningLimit: 5000 },
})
