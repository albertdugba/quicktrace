<div align="center">

<img src="docs/images/dock.png" alt="The Tracer, Quicktrace's mascot, carrying its issue count" width="260" />

# Quicktrace

**Find what makes your app slow while you build it, see the exact line, and know what to fix first.**

Quicktrace runs in your dev app. It watches real interactions, frames, layout and assets the way the browser measures them, points at the function, component and file:line responsible, and turns it all into a short list of fixes with their payoff. One click hands any of them to Claude, Codex or your agent of choice.

</div>

<p align="center">
  <img src="docs/images/panel-light.png" alt="The Quicktrace panel: fix-first list with mini pictures, and the inspector explaining a forced reflow" width="860" />
</p>

## What it finds

| | Quicktrace reports | And points at |
|---|---|---|
| **Slow interactions** (INP) | Clicks and key presses that take too long to paint, split into input delay, your handlers and rendering | The function doing the work, via CPU sampling |
| **Long tasks** | Frames that froze the page, and how many frames never drew | The script and the hottest function in it |
| **Forced reflows** | Layout thrashing: style writes followed by layout reads, often thousands of times | The exact line that read layout, with its call stack |
| **Slow renders** (React) | Expensive commits, re-renders caused only by a parent, cascading updates | The component that triggered it and the one that was slow |
| **Layout shifts** | Content that moved after it was painted | The element that moved *and* the one inserted above it |
| **Slow LCP** | Main content that appears late | The element, and whether the time went on the server, the download or rendering |
| **Heavy, oversized and render-blocking assets** | Big files, images far larger than shown, CSS that blocks first paint | The file and the element that uses it |

Everything is measured by the browser itself (Event Timing, Long Animation Frames, Layout Instability, LCP, Resource Timing and the JS Self-Profiling API), then mapped back to your source through source maps and a small build-time annotation.

## Fix first

The default view isn't a list of symptoms. Issues with one root cause become **one fix**, written as an action, with what it buys you:

- **Batch the layout reads in `arrange()`**: `Board.vue:13`, makes the "Arrange tiles" click take 848ms. **−807ms per click**, fixes 2 issues.
- **Resize and compress `harbor-hero.png`**: 3.4MB, shown 4× smaller. **≈−3.3MB, ≈16s on slow 4G**, fixes 2 issues.

Each row carries a tiny to-scale picture of the problem. Estimates are marked `≈`. Prefer the raw view? Switch to **Kind** or **Component**.

## What happened, drawn to scale

Every issue opens with a short story instead of a dump of numbers: the frames a long task swallowed, the write → read → layout sawtooth of a reflow, the element inserted above the one that jumped, the pixels an oversized image throws away.

<p align="center">
  <img src="docs/images/story-reflow.png" alt="Forced reflow story: write, read, layout repeated 900 times" width="420" />
  <img src="docs/images/story-longtask.png" alt="Long task story: one frame swallowing many others" width="420" />
</p>
<p align="center">
  <img src="docs/images/story-shift.png" alt="Layout shift story: a banner inserted above content" width="420" />
  <img src="docs/images/story-image.png" alt="Oversized image story: most pixels thrown away" width="420" />
</p>

## Get started

### Vite (React, Vue, Preact, Solid, Svelte…)

```bash
pnpm add -D @quicktrace/unplugin
```

```ts
// vite.config.ts
import quicktrace from '@quicktrace/unplugin/vite'

export default defineConfig({
  plugins: [quicktrace() /* , react() or vue() … */],
})
```

The plugin only runs in the dev server; nothing ships to production. It injects the runtime before your app code, tags elements in JSX, `.vue` templates and `index.html` with their file, line and component, sends the `Document-Policy: js-profiling` header for CPU sampling, and loads the React adapter automatically when `react-dom` is installed.

| Option | Default | |
|---|---|---|
| `enabled` | `true` | Keep the plugin installed but inactive |
| `annotate` | `true` | Tag elements with source file and component |
| `react` | auto | Load the React adapter (on when `react-dom` is installed) |
| `profiling` | `true` | Sample CPU stacks via the JS Self-Profiling API (Chromium) |

### Anything else (Angular CLI, webpack, plain HTML)

```bash
pnpm add -D quicktrace
```

```ts
// First line of your entry file (e.g. src/main.ts), in development only
import 'quicktrace/auto'
```

Without the plugin you still get every measurement and source-mapped stacks. Components are named from their custom-element hosts (Angular's `<app-orders>` becomes `<Orders>`). For CPU sampling, serve the page with `Document-Policy: js-profiling` (in Angular: `serve.options.headers` in `angular.json`).

Want options or your own theme switch?

```ts
import { init, setTheme } from 'quicktrace'

init({ position: 'bottom-right', thresholds: { 'slow-interaction': { needsImprovement: 150, poor: 400 } } })
setTheme('dark') // or 'light' / 'system'; call it from your app's own theme toggle
```

## Using it

- **The Tracer** sits in a corner carrying your issue count. Its eye turns amber or red when something is slow, and it falls asleep when nothing happens. Click it, or press <kbd>⌥</kbd><kbd>⇧</kbd><kbd>Q</kbd>. Drag it to any corner.
- **Inspect mode** (<kbd>⌥</kbd><kbd>⇧</kbd><kbd>C</kbd>, or the cursor button): hover any element to see its component, file and issues. Click it to **measure that element live**: its interactions, the renders inside it, its layout shifts and DOM size, with a breadcrumb to widen the selection. <kbd>⌘</kbd>-click opens its source instead.
- **Pages:** single-page apps are tracked per route, including Chromium's soft navigations, so each page keeps its own issues, INP, CLS and LCP.
- **Copy prompt** gives your agent the measurement, the code at fault, the call stack, the fix guidance and the measurement conditions (dev build, sampling rate, React mode), plus Chrome DevTools' own insight names.
- Add `?quicktrace=off` to the URL to turn it off for a page load.

<p align="center">
  <img src="docs/images/tracer-moods.png" alt="The Tracer's moods: idle, scanning, alert, severe, inspecting, celebrating, sleeping" width="760" />
</p>

## Does it actually work?

`apps/bench` is a reproducible benchmark: 11 planted performance bugs with an answer key (the line to change is marked `// @bug`), a clean control page, and Playwright driving real mouse and keyboard input in Chromium. react-scan runs on the same bugs for comparison.

| | Quicktrace | react-scan |
|---|---|---|
| Bugs found | **11 / 11** | 6 / 11 |
| Right component | **11 / 11** | 6 / 11 |
| Right file and line | **11 / 11** | 0 (doesn't report source) |
| False positives on the clean page | 0 | 0 |
| Overhead on a 10,000-row update | +23% | +1,074% |

After each known fix, the browser's own numbers drop (for example 536 → 56ms, CLS 0.131 → 0) and Quicktrace goes quiet. Method, caveats and every number: [`apps/bench/RESULTS.md`](apps/bench/RESULTS.md). The bugs were planted by us, so treat this as a regression suite and a proof of capability, not an independent evaluation.

The same kinds of bugs are rebuilt in **Vue** (`apps/vue-harbor`) and **Angular** (`apps/angular-ops`), and Quicktrace finds them there too, with component and line.

## How it works

```
Browser APIs ──► Collectors ──► Attribution ─────────► Issue store ──► Panel · Agent prompt
(Event Timing,   (raw entries    (source maps, CPU       (dedupe, rate    (fixes, stories,
 LoAF, LCP, …)    to issues)      samples, layout-read    vs budget,       inspector,
                                  capture, fibers)        per page)        copy prompt)
        ▲ Vite plugin: file:line and component on every element
        ▲ React adapter: commits, render cost, why each component rendered
```

The trick behind exact-line reflows: Long Animation Frames tell Quicktrace that a script forced layout, which switches on timed wrappers around layout reads (`offsetHeight`, `getBoundingClientRect`…). Only slow reads capture a stack, so the next time it happens you get the exact line, at almost no cost until then.

## Repo layout

| | |
|---|---|
| `packages/protocol` | The `Issue` model shared by everything |
| `packages/core` | Collectors, attribution, budgets, store, fixes (`buildFixes`), prompt formatter. Browser-only, no UI |
| `packages/overlay` | The Tracer, panel, stories and on-page highlights (Preact in a Shadow DOM, positioned with Floating UI) |
| `packages/react` | React adapter: commits, render cost, why components rendered, element watching (via bippy) |
| `packages/unplugin` | Vite plugin: runtime injection, JSX / Vue / HTML annotation, profiling header |
| `packages/quicktrace` | The package you install: `init()`, `setTheme()`, `quicktrace/auto` |
| `packages/mcp` | Agent tool contract (server coming) |
| `apps/crm` | Relay CRM, a realistic React app with real performance problems |
| `apps/vue-harbor`, `apps/angular-ops` | The same kinds of problems in Vue and Angular |
| `apps/bench` | The benchmark, plus scripts that screenshot the panel |
| `apps/playground`, `apps/react-compare` | Small demos, and react-scan side by side |

## Develop

```bash
pnpm install
pnpm dev                              # playground on :5199
pnpm --filter crm dev                 # Relay CRM on :5201
pnpm --filter vue-harbor dev          # Vue app on :5202
pnpm --filter angular-ops dev         # Angular app on :5203
pnpm test && pnpm typecheck && pnpm build
pnpm --filter bench bench             # full benchmark (~17 min, Chromium via Playwright)
```

Requirements: Node 22 and pnpm 10. Measurement is Chromium-first: Long Animation Frames, soft navigations and JS Self-Profiling are Chromium APIs. Other browsers get the rest.

## Roadmap

- **Agents:** page-registered tools over WebMCP and the Chrome DevTools MCP (`list_issues`, `get_issue_prompt`, `measure_element`, `verify_fixed`), an MCP server, and a Playwright helper (`expectNoPerformanceIssues()`) for CI.
- **Render adapters for Vue and Angular**, like the React one.
- **Lighter source-map work**, off the main thread, for very large bundles.

## License

MIT
