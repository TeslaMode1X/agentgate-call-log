import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig, type Alias } from 'vite'

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export const sharedAlias: Alias = { find: '@shared', replacement: fromRoot('shared') }

/**
 * One build configuration for both versions, so that only the source code differs.
 *
 * Modes used by the measurement scripts:
 * - `profiling`: the profiling build of React DOM plus the React DevTools hook, not minified;
 * - `no-memo`, `no-virtualization`, `no-memo-no-virtualization`, `no-shared-formatters`: the ablation
 *   experiment. It replaces `react` or `react-window` by a stub from `experiments/`, or `lib/format`
 *   by the file of the initial version. App code stays untouched.
 */
export const defineAppConfig = (version: 'initial' | 'optimized') =>
  defineConfig(({ mode }) => {
    const variant = mode === 'production' || mode === 'development' ? version : `${version}-${mode}`
    return {
      publicDir: fromRoot('shared/public'),
      resolve: { alias: [sharedAlias, ...experimentAliases(mode)] },
      plugins: [
        react(),
        mode.includes('no-memo') && {
          name: 'ablation-no-memo',
          enforce: 'pre' as const,
          // Only the app itself loses memoization; libraries keep the real React.
          resolveId(source: string, importer?: string) {
            const isAppCode = importer?.startsWith(fromRoot('optimized/src'))
            return source === 'react' && isAppCode ? fromRoot('experiments/react-no-memo.ts') : null
          },
        },
        mode === 'profiling' && {
          name: 'react-devtools-hook',
          // The hook must be installed before React loads, so it goes in front of the app entry.
          transformIndexHtml: {
            order: 'pre' as const,
            handler: (html: string) =>
              html.replace(
                '<script type="module"',
                `<script type="module" src="/@fs${fromRoot('experiments/devtools-backend.ts')}"></script>\n    <script type="module"`,
              ),
          },
        },
        mode === 'production' &&
          visualizer({
            filename: fromRoot(`.measure/bundle-${version}.html`),
            title: `Bundle of the ${version} version`,
            gzipSize: true,
          }),
      ],
      build: {
        outDir: fromRoot(`dist/${variant}`),
        emptyOutDir: true,
        minify: mode !== 'profiling',
        chunkSizeWarningLimit: 2000,
      },
    }
  })

function experimentAliases(mode: string): Alias[] {
  const aliases: Alias[] = []
  if (mode === 'profiling') {
    aliases.push({ find: /^react-dom\/client$/, replacement: 'react-dom/profiling' })
  }
  if (mode.includes('no-virtualization')) {
    aliases.push({
      find: /^react-window$/,
      replacement: fromRoot('experiments/react-window-stub.tsx'),
    })
  }
  if (mode === 'no-shared-formatters') {
    aliases.push({
      find: /^\.\.\/lib\/format$/,
      replacement: fromRoot('initial/src/lib/format.ts'),
    })
  }
  return aliases
}
