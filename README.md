# AgentGate Call Log — performance before and after

AgentGate is a console for a controller that checks every tool call of a university's LLM agent (see
Assignment 1). This project is its **call log**: a data grid with **5,000 records**, search, filters,
sorting, statistics, charts and a PDF report.

The repository holds **two versions of the same application**. They look and behave the same and use the
same data and styles; only the code differs:

- [`initial/`](initial/src) — straightforward code with typical performance problems;
- [`optimized/`](optimized/src) — the same features after profiling and optimization.

![The call log](docs/screenshots/app-log.png)

## Results in short

| Metric                                |  Initial | Optimized | Change |
| ------------------------------------- | -------: | --------: | -----: |
| Lighthouse performance score          |       70 |       100 |   +43% |
| Lighthouse Total Blocking Time        | 3,059 ms |      0 ms |  −100% |
| Lighthouse Largest Contentful Paint   |   578 ms |    366 ms |   −37% |
| First paint, 10 Mbit/s                |   548 ms |    256 ms |   −53% |
| Table on the screen, 10 Mbit/s        | 2,103 ms |    311 ms |   −85% |
| JavaScript of the start page, gzip    |   372 KB |     91 KB |   −76% |
| Unused JavaScript on the start page   | 1,022 KB |    193 KB |   −81% |
| Type a character in Search            |   792 ms |     11 ms |   −99% |
| Sort by a column                      | 1,987 ms |     14 ms | −99.3% |
| Select a row                          |   904 ms |     18 ms |   −98% |
| Flag a row                            |   666 ms |    9.7 ms |   −99% |
| Main thread busy without user actions |      68% |      0.3% | −99.6% |
| DOM elements                          |   75,091 |       364 | −99.5% |
| JavaScript heap                       |    39 MB |    3.5 MB |   −91% |

Interactions are timed on production builds with a 2x CPU slowdown, from the input event to the next painted frame.

Full analysis: **[docs/performance.md](docs/performance.md)** · all tables:
[docs/results/summary.md](docs/results/summary.md)

> All records are synthetic: a seeded generator creates the same log on every start.

## Getting started

Requirements: **Node.js ≥ 22.19** and npm.

```bash
npm install
npm run build
npm run preview
```

| Version   | Production build (`npm run preview`) | Development             |
| --------- | ------------------------------------ | ----------------------- |
| Initial   | http://localhost:4181                | `npm run dev:initial`   |
| Optimized | http://localhost:4182                | `npm run dev:optimized` |

Add `?rows=2000` (or any other number) to the address to change the size of the log.

## Scripts

| Command           | Description                                                                 |
| ----------------- | --------------------------------------------------------------------------- |
| `npm run build`   | Builds both versions into `dist/`                                           |
| `npm run preview` | Serves both builds with gzip                                                |
| `npm run check`   | Type check, ESLint and tests                                                |
| `npm run measure` | Repeats all measurements and rewrites `docs/results` and `docs/screenshots` |

`npm run measure` takes about ten minutes and needs Chrome. Set `CHROME_PATH`, or install a separate copy
with `npx @puppeteer/browsers install chrome --path ~/.cache/puppeteer`.

## Project structure

```
├── shared/        # used by both versions: record types, data generator, labels, styles
├── initial/       # version 1: before optimization
├── optimized/     # version 2: after optimization
├── experiments/   # stubs for the ablation experiment, the React DevTools panel for profiling
├── scripts/       # measurements: interactions, loading, React Profiler, traces, screenshots
├── test/          # both versions give the same results; memoization and virtualization work
└── docs/          # performance.md (analysis), results/, screenshots/
```

Both versions have the same file names, so the optimization can be read as a diff:

```bash
diff -ru initial/src optimized/src
```

## Tech stack

React 19, TypeScript 6 (strict), Vite 8, React Router 8, Recharts, jsPDF, react-window 2 (optimized version
only), lodash (initial version only). Tests: Vitest and Testing Library. Measurements: Lighthouse,
puppeteer-core, react-devtools-inline, rollup-plugin-visualizer.
