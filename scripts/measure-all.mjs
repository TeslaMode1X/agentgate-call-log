/**
 * Repeats every measurement: builds all variants (in parallel) and runs the scripts one after
 * another, because parallel runs would slow each other down. Takes about ten minutes.
 */
import { spawn } from 'node:child_process'
import { ROOT } from './serve.mjs'

const run = (command, ...args) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: ROOT, stdio: 'inherit' })
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} failed`)),
    )
  })
const build = (folder, mode) =>
  run('npx', 'vite', 'build', folder, '--mode', mode, '--logLevel', 'warn')

await Promise.all([
  build('initial', 'production'),
  build('optimized', 'production'),
  build('initial', 'profiling'),
  build('optimized', 'profiling'),
  build('optimized', 'no-memo'),
  build('optimized', 'no-virtualization'),
  build('optimized', 'no-memo-no-virtualization'),
  build('optimized', 'no-shared-formatters'),
  build('experiments/devtools-panel', 'production'),
])
for (const experiment of ['main', 'scaling', 'ablation']) {
  await run('node', 'scripts/measure-interactions.mjs', experiment)
}
await run('node', 'scripts/measure-loading.mjs')
await run('node', 'scripts/profile-react.mjs')
await run('node', 'scripts/record-traces.mjs')
await run('node', 'scripts/take-screenshots.mjs')
await run('node', 'scripts/summarize.mjs')
