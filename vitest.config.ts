import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { sharedAlias } from './vite.base.ts'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: [sharedAlias] },
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['test/**/*.test.{ts,tsx}'],
  },
})
