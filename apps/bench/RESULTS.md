# Quicktrace bench

A reproducible check that Quicktrace finds real performance bugs, points at the
right code, stays quiet when there is nothing to find, and doesn't distort what
it measures. It also compares Quicktrace with react-scan on the same bugs.

## Method

- **App:** `src/cases/`, 11 planted bugs plus a clean control page (`?case=clean`). Each bug's
  fix lives behind `?fixed`. The line a developer would change is marked `// @bug`, and the
  answer key (`e2e/cases.ts`) reads those markers, so line numbers can't drift.
- **Browser:** Playwright drives full Chromium (new headless) with real mouse and keyboard input,
  so the browser records genuine interactions. Synthetic `dispatchEvent` calls don't count as
  interactions.
- **Isolation:** three dev servers (Quicktrace / react-scan / no tool), so the tools never measure
  each other. React 19 dev build with StrictMode, like a normal Vite app.
- **Ground truth:** an independent `PerformanceObserver` is installed before any app or tool code
  runs (`e2e/raw.ts`). It provides the before/after, overhead and accuracy numbers.
- **Fairness to react-scan:** react-scan 0.5.7 is scored on everything it shows the user. That
  includes its toolbar notifications, read through a read-only hook, because they aren't in its
  public API. Its notifications count only when react-scan grades them above "low" by its own
  thresholds (interactions ≥ 200ms, dropped frames ≥ 50ms). It never reports file or line, so
  that column measures a capability, not a failure.

Run it: `pnpm --filter bench bench` (about 17 minutes; writes `results/report.md`).

## Caveats

- These bugs were planted by the people who built Quicktrace, so this is a regression suite and a
  proof of capability, not an independent evaluation. The real test is other people's apps.
- "Line" accepts the function's declaration when the bug is inside it: CPU sampling resolves to
  functions, not lines. For the late LCP, the credit is for naming the late `<h1>` (the
  symptom); Quicktrace doesn't name the 3-second delay that caused it.
- Accuracy matches the browser exactly because Quicktrace reads the same browser APIs. That shows
  nothing is lost or misattributed on the way; it isn't a second, independent opinion.
- Overhead is dev-only and N=5. The largest cost, +23%, is the React adapter on a 10,000-component
  update.
- After the search fix, the worst keystroke is still 128ms. The list catches up in a deferred
  render, which is below budget, so Quicktrace correctly stays quiet.

---

Generated 2026-12-02T02:11:20.896Z · Chromium (Playwright, new headless) · React 19 dev build, StrictMode · real mouse and keyboard input

## 1. Planted bugs: found, component, exact line

| Bug                                                 | Kind             | Quicktrace found | component |  line  | react-scan found | component | line  |
| --------------------------------------------------- | ---------------- | :--------------: | :-------: | :----: | :--------------: | :-------: | :---: |
| Layout thrashing in a click handler                 | forced-reflow    |        ✅        |    ✅     |   ✅   |        ✅        |    ✅     |  ❌   |
| Heavy plain-JS work in a click handler              | slow-interaction |        ✅        |    ✅     |   ✅   |        ✅        |    ✅     |  ❌   |
| Context update re-renders 10,000 rows per keystroke | slow-interaction |        ✅        |    ✅     |   ✅   |        ✅        |    ✅     |  ❌   |
| O(n²) computation inside render                     | slow-interaction |        ✅        |    ✅     |   ✅   |        ✅        |    ✅     |  ❌   |
| Clock state re-renders a 4,500-cell grid 4×/s       | slow-render      |        ✅        |    ✅     |   ✅   |        ✅        |    ✅     |  ❌   |
| Banner injected above content after load            | layout-shift     |        ✅        |    ✅     |   ✅   |        ❌        |    ❌     |  ❌   |
| 2400×1600 image shown at 240×160                    | oversized-image  |        ✅        |    ✅     |   ✅   |        ❌        |    ❌     |  ❌   |
| 2.9 MB uncompressed hero image                      | heavy-resource   |        ✅        |    ✅     |   ✅   |        ❌        |    ❌     |  ❌   |
| Main content rendered 3s late                       | slow-lcp         |        ✅        |    ✅     |   ✅   |        ❌        |    ❌     |  ❌   |
| Background poll blocks the main thread every second | long-frame       |        ✅        |    ✅     |   ✅   |        ✅        |    ✅     |  ❌   |
| Slow render-blocking stylesheet                     | render-blocking  |        ✅        |    ✅     |   ✅   |        ❌        |    ❌     |  ❌   |
| **Total (of 11)**                                   |                  |      **11**      |  **11**   | **11** |      **6**       |   **6**   | **0** |

“Line” means the tool pointed at a line marked `@bug` (±1): the line to change, or the declaration of the function that contains it (CPU sampling resolves to functions, not lines), or for the layout shift the inserted element. Issues about the first render do not count for bugs that live in updates. For network issues, naming the resource counts. react-scan never reports source locations, so its line column is ❌ by design, not by failure.

### What each tool said

- **Layout thrashing in a click handler** (answer: <Reflow>, `src/cases/Reflow.tsx:21`)
  - Quicktrace: “Forced reflow in equalize()” → src/cases/Reflow.tsx:21
  - react-scan: Slow interaction 512ms on Reflow; top renders: —
- **Heavy plain-JS work in a click handler** (answer: <Checkout>, `src/lib/pricing.ts:8,11`)
  - Quicktrace: “Slow click on button "Calculate total"” → src/lib/pricing.ts:8
  - react-scan: Slow interaction 304ms on Checkout; top renders: Checkout
- **Context update re-renders 10,000 rows per keystroke** (answer: <Row> / <Search>, `src/cases/Search.tsx:8`)
  - Quicktrace: “<Search> update rendered 10,000 × <Row>” → src/cases/Search.tsx:7
  - react-scan: Slow interaction 3408ms on Search; top renders: Search, Row
- **O(n²) computation inside render** (answer: <Chart>, `src/cases/Dashboard.tsx:6,9,15`)
  - Quicktrace: “<Chart> took 284ms to re-render (update in <Dashboard>)” → src/cases/Dashboard.tsx:14
  - react-scan: Dropped frames 306ms; top renders: Chart, Dashboard
- **Clock state re-renders a 4,500-cell grid 4×/s** (answer: <BuggyTicker> / <Cell>, `src/cases/Ticker.tsx:37`)
  - Quicktrace: “Main thread blocked by BuggyTicker()” → src/cases/Ticker.tsx:36
  - react-scan: Dropped frames 168ms; top renders: BuggyTicker, Cell, Ticker
- **Banner injected above content after load** (answer: <News> / <Promo>, `src/cases/News.tsx:5,18`)
  - Quicktrace: “<Promo> inserted above <News> shifted the layout” → src/cases/News.tsx:5
  - react-scan: nothing
- **2400×1600 image shown at 240×160** (answer: <Gallery>, `src/cases/Gallery.tsx:8`)
  - Quicktrace: “Image 100× larger than displayed” → src/cases/Gallery.tsx:8
  - react-scan: nothing
- **2.9 MB uncompressed hero image** (answer: <Hero>, `src/cases/Hero.tsx:7`, hero-noise.png)
  - Quicktrace: “Heavy image: hero-noise.png” → src/cases/Hero.tsx:7
  - react-scan: nothing
- **Main content rendered 3s late** (answer: <Landing>, `src/cases/Landing.tsx:9,15`)
  - Quicktrace: “Largest paint is h1 "Ship faster with fewer regressions in ev…"” → src/cases/Landing.tsx:15
  - react-scan: nothing
- **Background poll blocks the main thread every second** (answer: <Poller>, `src/cases/Poller.tsx:6,8`)
  - Quicktrace: “Main thread blocked by parseFeed()” → src/cases/Poller.tsx:6
  - react-scan: Dropped frames 262ms; top renders: —
- **Slow render-blocking stylesheet** (answer: —, `blocking.html:7`, slow.css)
  - Quicktrace: “Render-blocking stylesheet: slow.css” → slow.css
  - react-scan: nothing

## 2. Control page (no bugs): false positives

- Quicktrace: **0** issue(s)
- react-scan: **0** notification(s) graded above “low” (4 shown in total, all green)

## 3. Fix and re-measure

Browser numbers recorded with no tool loaded, before and after applying the known fix; then whether Quicktrace still reports the bug.

| Bug                                                 | Metric                      |  Before |  After | Quicktrace after fix                                                                                                            |
| --------------------------------------------------- | --------------------------- | ------: | -----: | ------------------------------------------------------------------------------------------------------------------------------- |
| Layout thrashing in a click handler                 | Worst interaction           |  536 ms |  56 ms | quiet ✅                                                                                                                        |
| Heavy plain-JS work in a click handler              | Worst interaction           |  296 ms |  40 ms | quiet ✅                                                                                                                        |
| Context update re-renders 10,000 rows per keystroke | Worst interaction           |  280 ms | 128 ms | quiet ✅<br><sub>separately flags page-load cost: “Initial render of <Search> took 109ms”</sub>                                 |
| O(n²) computation inside render                     | Worst interaction           |  280 ms |  16 ms | quiet ✅<br><sub>separately flags page-load cost: “Initial render of <Dashboard> took 262ms”</sub>                              |
| Clock state re-renders a 4,500-cell grid 4×/s       | Main-thread blocking (3.5s) |  330 ms |  67 ms | quiet ✅<br><sub>separately flags page-load cost: “Initial render of <Ticker> took 74ms”, “Main thread blocked by Grid()”</sub> |
| Banner injected above content after load            | CLS                         |   0.131 |  0.000 | quiet ✅                                                                                                                        |
| 2400×1600 image shown at 240×160                    | Decoded / shown pixels      |  100.0× |   1.0× | quiet ✅                                                                                                                        |
| 2.9 MB uncompressed hero image                      | Image bytes                 | 2814 KB |  22 KB | quiet ✅                                                                                                                        |
| Main content rendered 3s late                       | LCP                         | 3168 ms | 124 ms | quiet ✅                                                                                                                        |
| Background poll blocks the main thread every second | Main-thread blocking (3.5s) | 1008 ms |   0 ms | quiet ✅                                                                                                                        |
| Slow render-blocking stylesheet                     | First contentful paint      | 1636 ms | 116 ms | quiet ✅                                                                                                                        |

## 4. Overhead

Median of repeated runs of the same workload. Interaction cases: worst interaction latency; ticker: main-thread blocking over 3.5s.

| Workload                                            | No tool |    Quicktrace |       react-scan |
| --------------------------------------------------- | ------: | ------------: | ---------------: |
| Heavy plain-JS work in a click handler              |  288 ms |  288 ms (+0%) |     296 ms (+3%) |
| Context update re-renders 10,000 rows per keystroke |  280 ms | 344 ms (+23%) | 3288 ms (+1074%) |
| O(n²) computation inside render                     |  288 ms |  304 ms (+6%) |     280 ms (-3%) |
| Layout thrashing in a click handler                 |  496 ms | 552 ms (+11%) |     512 ms (+3%) |
| Clock state re-renders a 4,500-cell grid 4×/s       |  276 ms |  296 ms (+7%) |    337 ms (+22%) |

## 5. Accuracy against the browser

Quicktrace’s page metrics compared with the browser’s own entries, recorded by an independent observer in the same run.

| Run       | Metric           | Browser | Quicktrace |
| --------- | ---------------- | ------: | ---------: |
| reflow    | INP (worst of 3) |  552 ms |     552 ms |
| checkout  | INP (worst of 2) |  288 ms |     288 ms |
| search    | INP (worst of 9) |  352 ms |     352 ms |
| dashboard | INP (worst of 3) |  312 ms |     312 ms |
| news      | CLS              |   0.131 |      0.131 |
| landing   | LCP              | 3184 ms |    3184 ms |
