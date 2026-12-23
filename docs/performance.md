# Performance analysis of the AgentGate call log

- [1. What was measured and how](#1-what-was-measured-and-how)
- [2. Bottlenecks of the initial version](#2-bottlenecks-of-the-initial-version)
- [3. Rendering optimization](#3-rendering-optimization)
- [4. Loading optimization](#4-loading-optimization)
- [5. Results](#5-results)
- [6. Which technique had the greatest impact](#6-which-technique-had-the-greatest-impact)
- [7. Trade-offs](#7-trade-offs)
- [8. Limits of the experiment](#8-limits-of-the-experiment)

## 1. What was measured and how

Both versions show the same 5,000 records in 12 columns. They share the data generator and the styles, are
built with the same configuration and are served with gzip.

| Tool                               | Question                                            | Script                     |
| ---------------------------------- | --------------------------------------------------- | -------------------------- |
| React DevTools Profiler            | Which components render on each action, and why?    | `profile-react.mjs`        |
| Chrome DevTools, Performance panel | What keeps the main thread busy?                    | `record-traces.mjs`        |
| Chrome DevTools, Coverage          | How much of the loaded JavaScript is used?          | `measure-loading.mjs`      |
| Lighthouse (desktop preset)        | How does the page load?                             | `measure-loading.mjs`      |
| Scripted interactions in Chrome    | How long does the user wait after a click or a key? | `measure-interactions.mjs` |
| rollup-plugin-visualizer           | What is inside the bundles?                         | `npm run build`            |

**Interactions** run on production builds with a 2x CPU slowdown, which brings the test machine (Apple M1
Pro) closer to an ordinary office computer. The time goes from the input event to the next painted frame, as
in the INP metric. Tables show the median of 5 runs. At the usual 4x slowdown the initial version could not be
measured at all: one clock tick took 1.1 s, longer than the interval between ticks, so the page never
became idle.

**Loading** is measured twice. Lighthouse uses its default mode: it loads the page without limits and
simulates a slower network, which gives comparable scores. Because the simulation is too optimistic about the
first paint of a script-rendered page, the page is also loaded for real at 10 Mbit/s with the same 2x CPU
slowdown. Tables show the median of 3 runs.

The React Profiler needs the profiling build of React DOM (`vite build --mode profiling`). Its render
times are higher than in production, so they are used only to compare components.

## 2. Bottlenecks of the initial version

![React DevTools Profiler, initial version](screenshots/profiler-initial.png)

The ranked chart shows a commit in which the user did nothing. The update comes from `App`, which owns the
one-second clock, and all 5,000 `CallRow` components render again. Every bar at the top right is one more
tick. User actions cost the same: any of them renders the whole page.

| Action                     | Initial: components | of them CallRow | render time | Optimized: components | of them CallRow | render time |
| -------------------------- | ------------------: | --------------: | ----------: | --------------------: | --------------: | ----------: |
| Select a row               |               5,005 |           5,000 |      226 ms |                    23 |               1 |      0.7 ms |
| Flag a row                 |               5,018 |           5,000 |      226 ms |                    30 |               1 |      0.4 ms |
| Type one character         |               5,005 |           5,000 |      228 ms |                    23 |               0 |      4.4 ms |
| Sort by latency            |               5,005 |           5,000 |      235 ms |                    39 |              17 |        3 ms |
| Clock tick, no user action |               5,018 |           5,000 |      259 ms |                     1 |               0 |        0 ms |

To select one row, 5,005 components render, although only one row and the details panel change. `CallRow`,
`Toolbar`, `StatsPanel` and, on a clock tick, `Header` are the components with unnecessary renders.

![Performance panel, initial version](screenshots/performance-initial.png)

The trace holds the same scenario for both versions: load the page, select a row, type one character, wait 2.5
seconds. Red stripes mark tasks longer than 50 ms. In the initial version they follow each other almost without
a gap, and most of them are clock ticks; the click and the key press have to wait for their turn.

The Bottom-up view points to one function: `formatTime` takes 79% of the time spent in the JavaScript of the page
(5,951 of 7,487 ms, see [`cpu-profile.json`](results/cpu-profile.json)). It calls `toLocaleString`, which creates a
new `Intl` formatter for each of the 5,000 dates on every render.

| #   | Problem                                                                   | Evidence                                              | Where                                                                                                                   |
| --- | ------------------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| B1  | All 5,000 rows are in the DOM                                             | 75,091 elements; Lighthouse: DOM size                 | [`CallTable.tsx`](../initial/src/components/CallTable.tsx)                                                              |
| B2  | Every state change renders every row; new inline callbacks on each render | Profiler: 5,000 `CallRow` renders to select one row   | [`CallTable.tsx`](../initial/src/components/CallTable.tsx), [`CallLogPage.tsx`](../initial/src/pages/CallLogPage.tsx)   |
| B3  | The one-second clock is state of `App`                                    | Main thread busy 68% of the time with no user actions | [`App.tsx`](../initial/src/App.tsx)                                                                                     |
| B4  | Filtering, sorting and statistics run on every render                     | Called on selection, flags and clock ticks            | [`CallLogPage.tsx`](../initial/src/pages/CallLogPage.tsx), [`StatsPanel.tsx`](../initial/src/components/StatsPanel.tsx) |
| B5  | A new `Intl` formatter for every cell; a full sort for each percentile    | `formatTime` takes 79% of the JavaScript time         | [`format.ts`](../initial/src/lib/format.ts), [`calls.ts`](../initial/src/lib/calls.ts)                                  |
| B6  | One bundle: charts, PDF export and all of lodash load with the first page | 372 KB gzip, 83% unused on the start page             | [`App.tsx`](../initial/src/App.tsx)                                                                                     |

## 3. Rendering optimization

| Technique                      | Where                                                                                                                                                                                      | Solves |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Virtualization, `react-window` | [`CallTable.tsx`](../optimized/src/components/CallTable.tsx): only the visible rows and a small reserve exist in the DOM                                                                   | B1     |
| `React.memo`                   | `CallRow`, `CallTable`, `Toolbar`, `StatsPanel`, `CallDetails`, `Header`: a component renders only when its props change                                                                   | B2, B4 |
| `useCallback`                  | [`App.tsx`](../optimized/src/App.tsx), [`useCallLog.ts`](../optimized/src/hooks/useCallLog.ts): stable callbacks; without them `memo` would see new props every time                       | B2     |
| `useMemo`                      | [`useCallLog.ts`](../optimized/src/hooks/useCallLog.ts): filtering and sorting are two separate steps, each runs only when its input changes                                               | B4     |
| State moved down               | [`FreshnessLabel.tsx`](../optimized/src/components/FreshnessLabel.tsx) owns the clock, so a tick renders one label                                                                         | B3     |
| Cheaper calculations           | [`format.ts`](../optimized/src/lib/format.ts), [`calls.ts`](../optimized/src/lib/calls.ts): shared formatters, one pass for the counters, one sort for both percentiles, a `Set` for flags | B5     |

Two details worth knowing:

- **Why there are two row components.** `react-window` gives a row its position in a `style` object.
  `VirtualRow` puts that style on a wrapper and picks the props of one record; `CallRow` gets only stable
  values, so `memo` can skip it. When a flag changes, every visible `VirtualRow` runs, but only one `CallRow`.
- **Where `useMemo` is not used.** `StatsPanel` calculates the statistics while rendering. It is wrapped in
  `memo` and gets a memoized array, so the calculation already runs only for a new array.

![React DevTools Profiler, optimized version](screenshots/profiler-optimized.png)

## 4. Loading optimization

| Initial                                           | Optimized                                             |
| ------------------------------------------------- | ----------------------------------------------------- |
| ![Initial bundle](screenshots/bundle-initial.png) | ![Optimized bundle](screenshots/bundle-optimized.png) |

- **Routes.** `AnalyticsPage` (with Recharts) and `ReportPage` are loaded with `React.lazy` and `Suspense`.
  The call log is the start page and stays in the main bundle: loading it lazily would only add a request.
- **A library on demand.** jsPDF is imported by the click on _Download PDF_, not by opening the page.
- **lodash removed.** Five functions were used, but the CommonJS package cannot be tree-shaken. Native
  methods replaced them, and tests check that the results are equal.
- **Preloading.** Hovering or focusing a navigation link starts the download of its page, which hides part of
  the delay that lazy loading adds.
- **Failure.** `LazyBoundary` shows a message if a chunk cannot be downloaded.

`html2canvas`, `canvg` and `dompurify` on the maps are optional parts of jsPDF. They are separate chunks in both
versions and are never loaded, because the report does not use them.

| Chunk (gzip)    | Loaded when              | Initial         | Optimized |
| --------------- | ------------------------ | --------------- | --------- |
| Main bundle     | always                   | 372 KB          | 91 KB     |
| `AnalyticsPage` | the Analytics page opens | in the main one | 126 KB    |
| `ReportPage`    | the Report page opens    | in the main one | 1 KB      |
| `pdf` (jsPDF)   | the first PDF export     | in the main one | 136 KB    |

| Initial                                                    | Optimized                                                      |
| ---------------------------------------------------------- | -------------------------------------------------------------- |
| ![Lighthouse, initial](screenshots/lighthouse-initial.png) | ![Lighthouse, optimized](screenshots/lighthouse-optimized.png) |

## 5. Results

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

![Performance panel, optimized version](screenshots/performance-optimized.png)

The same scenario as in section 2: scripting takes 112 ms instead of 7,684 ms. The main thread is busy only while
the page loads; the click, the key press and the clock ticks are barely visible.

## 6. Which technique had the greatest impact

To find out, the optimized version was built again with one technique switched off. The app code stayed the
same: at build time an alias replaced `react` by a stub in which `memo`, `useMemo` and `useCallback` do
nothing, `react-window` by a list that renders every row (see [`experiments/`](../experiments)), or
`lib/format` by the file of the initial version.

| Optimized version                      | Table shown, ms | Typing, ms | Sort, ms | Select, ms | Idle CPU, % | DOM elements | Heap, MB |
| -------------------------------------- | --------------: | ---------: | -------: | ---------: | ----------: | -----------: | -------: |
| All techniques                         |             148 |         11 |       14 |        8.9 |         0.2 |          364 |      3.5 |
| Without memo, useMemo, useCallback     |             157 |         12 |       16 |         15 |         0.2 |          364 |      3.5 |
| Without virtualization                 |           1,113 |         65 |    1,384 |        111 |           2 |       80,091 |       25 |
| Without memoization and virtualization |           1,167 |        154 |    1,316 |        192 |           2 |       80,091 |       25 |
| Without shared formatters              |             160 |         14 |       19 |         11 |         0.2 |          364 |      3.5 |

1. **Virtualization has the greatest impact.** It is the only technique whose removal is visible in every
   column: the table appears 7.5 times later, sorting takes 1,384 ms instead of 14 ms, and the heap grows
   from 3.5 to 25 MB. Memoization does not help sorting (1,316 ms without it): the browser itself has to create,
   move and lay out 80,000 elements.
2. **The shared date formatter is the cheapest fix of the most expensive line.** In the initial version
   `formatTime` takes 79% of the JavaScript time. After virtualization only the dates of 17 rows are
   formatted, so removing the shared formatter costs little (typing 11 → 14 ms, sorting 14 → 19 ms):
   virtualization hides this problem as well.
3. **Memoization matters when many rows are rendered.** Without virtualization it makes typing
   2.4 times faster (154 → 65 ms) and selection 1.7 times faster (192 → 111 ms). With virtualization
   the difference is a few milliseconds, less than one frame.
4. **Moving the clock down and cheaper calculations explain the rest.** With memoization and virtualization both switched off, selection still
   takes 192 ms instead of 904 ms in the initial version, and the idle load is 2% instead of 68%. This part
   comes from the shared formatters, the single-pass statistics and the clock that no longer renders the page.
5. **Code splitting decides the loading.** It affects a different metric: 372 → 91 KB of JavaScript before the
   first paint. Rendering techniques do not change it.

| Version, records | Table shown, ms | Typing, ms | Sort, ms | Select, ms | Idle CPU, % | DOM elements | Heap, MB |
| ---------------- | --------------: | ---------: | -------: | ---------: | ----------: | -----------: | -------: |
| initial, 1,000   |             567 |        124 |      278 |        139 |          14 |       15,091 |       12 |
| initial, 2,000   |             916 |        237 |      744 |        273 |          28 |       30,091 |       19 |
| initial, 5,000   |           1,823 |        792 |    1,987 |        904 |          68 |       75,091 |       39 |
| optimized, 1,000 |             148 |        9.8 |       13 |         17 |         0.3 |          364 |      2.8 |
| optimized, 2,000 |             142 |         10 |       12 |         19 |         0.2 |          364 |        3 |
| optimized, 5,000 |             155 |         11 |       14 |         18 |         0.3 |          364 |      3.5 |

In the initial version every column grows with the log: one typed character costs 124, 237 and 792 ms
for 1,000, 2,000 and 5,000 records. In the optimized version it stays near 11 ms, because the number of
rendered rows does not depend on the size of the log.

## 7. Trade-offs

- **More code and more rules.** The source grew from 665 to 811 lines. `memo` works only while every prop is
  stable: one inline callback silently switches it off. [`memo.test.tsx`](../test/memo.test.tsx) counts the
  renders and fails if that happens.
- **Memory.** `useMemo` keeps two more arrays of 5,000 references, tens of kilobytes. Virtualization saves far
  more: the heap went from 38.9 to 3.5 MB.
- **Rows outside the window do not exist in the DOM.** The browser's _Find on page_ and printing see only the
  visible rows, so search goes through the app. For screen readers the table declares its real size with
  `aria-rowcount` and `aria-rowindex`.
- **A fixed row height.** `react-window` needs to know it (36 px), so long text is cut with an ellipsis.
- **Scrolling now costs JavaScript.** New rows render while the user scrolls. In the test no frame was lost
  (the longest gap between frames was 16.8 ms), but heavier rows would need attention.
- **Lazy pages load later.** The first visit to Analytics downloads 126 KB. Preloading on hover hides part of
  this delay on a computer, but there is no hover on a touch screen.
- **Not everything is worth memoizing.** `useDeferredValue` was left out: a keystroke already takes 11 ms.

## 8. Limits of the experiment

- One computer and one browser. The absolute numbers will differ elsewhere; the ratios matter.
- The data is generated in the browser. With a real API both versions would wait for the same response.
- Single values of the initial version vary by hundreds of milliseconds, because an input may arrive during a
  clock tick and has to wait for it. The JSON files keep the minimum and the maximum next to the median.
- The CPU slowdown of Chrome is an approximation of a slower computer.
- Lighthouse waits for an idle page. The initial version never becomes idle, so its run stops at a 12-second
  limit set in `measure-loading.mjs`.
