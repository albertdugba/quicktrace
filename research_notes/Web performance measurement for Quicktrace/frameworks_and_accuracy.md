# Non-React framework performance profiling, framework-agnostic approaches, and dev-vs-prod measurement accuracy

Research date: 2026-12-01. Most of the official doc pages below showed no publication date. Where I could see a date or version, it is noted.

## How do Vue, Angular, Svelte, Solid, Preact, Qwik (and similar) expose rendering/performance data, and how do devtools use it?

### Takeaway
How much each framework exposes varies widely:
- **Angular (v20+):** the most complete, documented hook-in. It writes component, change-detection and lifecycle entries into a Chrome Performance panel custom track via `console.timeStamp`, but only in dev mode.
- **Vue:** dev-only `performance.mark` timings (init/compile/render/patch) plus an internal devtools event emitter (`perf:start`/`perf:end`, `component:updated`, etc.).
- **Preact:** a public, semver'd `options` hook API that its own devtools are built on.
- **Solid:** a separate debugger package wired through dev-only hooks.
- **Svelte 5:** official tooling here is reactivity tracing (`$inspect.trace`) rather than a render profiler.

For Quicktrace adapters, the most reusable pattern across frameworks is to read entries already written to the User Timing / DevTools extensibility channel and to subscribe to framework dev hooks where they exist.

### Cited Findings

**Vue**
- `app.config.performance = true` "enable[s] component init, compile, render and patch performance tracing in the browser devtool performance/timeline panel." It "only works in development mode and in browsers that support the performance.mark API." — [Vue API: app.config.performance](https://vuejs.org/api/application.html#app-config-performance)
- Vue's performance guide lists Chrome DevTools Performance panel (with `app.config.performance` markers) and the Vue DevTools extension for *local development*. It lists PageSpeed Insights and WebPageTest for *production* load performance. It splits performance into "Page Load Performance" and "Update Performance". — [Vue performance guide](https://vuejs.org/guide/best-practices/performance)
- Vue core's `runtime-core/src/devtools.ts` defines an emitter with these events: `app:init`, `app:unmount`, `component:updated`, `component:added`, `component:removed`, `component:emit`, `perf:start`, `perf:end`.
  - The perf hooks emit `(app, component.uid, component, type, time)`.
  - Events are buffered until a devtools hook attaches and dropped once devtools is known to be absent. A `__VUE_DEVTOOLS_HOOK_REPLAY__` global is used for replay.
  - Source: [vuejs/core devtools.ts (main)](https://raw.githubusercontent.com/vuejs/core/main/packages/runtime-core/src/devtools.ts)
- Vue DevTools docs say "The Timeline tab shows performance events, including the time spent rendering and updating components." — [Vue DevTools features](https://devtools.vuejs.org/guide/features)
  - Conflicting signal: a devtools-next commit reportedly listed the "Performance" and "Component Events" timelines as deprecated "due to high performance costs and potential memory leak risks." I saw this only in a search snippet and could not verify which state is current. — [devtools-next commit (via search)](https://redirect.github.com/vuejs/devtools-next/commit/d1e3a00)
- Sentry's Vue SDK attributes render cost to components with lifecycle-based spans:
  - The root render span is `ui.vue.render`.
  - Child spans are `ui.vue.[hook]`; for example, `ui.vue.mount` measures `beforeMount` to `mounted`.
  - `trackComponents` defaults to `false`. Default hooks are `activate`, `mount`, `update`.
  - The root span waits for a debounced `timeout` of 2000 ms.
  - Sentry warns that tracking more hooks adds more spans.
  - Source: [Sentry Vue component tracking](https://docs.sentry.io/platforms/javascript/guides/vue/features/component-tracking/)

**Angular**
- Angular DevTools Profiler draws each change-detection cycle as a bar, with taller bars taking longer. Clicking a cycle shows time per component/directive. A "Change detection" checkbox filters the flame graph to components that actually went through CD. — [angular.dev DevTools profiler](https://angular.dev/tools/devtools/profiler) (snippet via search)
- InfoQ (May 2021) says selecting a bar shows what triggered CD and whether the cycle risks frame drops. — [InfoQ 2021](https://www.infoq.com/news/2021/05/angular-devtools-profiler) (older material)
- Angular's Chrome DevTools integration (Angular 20+):
  - Enable it with `ng.enableProfiling()` in the console, or call `enableProfiling()` from `@angular/core` before `bootstrapApplication()` to capture startup. Then record in the Performance panel.
  - All Angular data goes on one custom track labelled "🅰️ Angular".
  - Source: [Chrome blog: profile Angular apps](https://developer.chrome.com/blog/perf-panel-profile-angular); [angular.dev profiling guide (v22 docs)](https://angular.dev/best-practices/profiling-with-chrome-devtools)
- Angular's track contents:
  - **Bootstrapping:** root component creation, initial CD, DI service creation.
  - **Component processing:** template execution, directive instantiation, lifecycle hooks.
  - **Change detection:** synchronization passes that show which components were checked and which were skipped (for example, OnPush components not marked dirty).
  - **Colour coding:** blue = developer TS (services, constructors, hooks), purple = compiled template code, green = entry points / reasons code ran.
  - **Deep links:** `angular-devtools://component/...` links need a Chrome flag.
  - "Having more than one synchronization pass suggest that state is updated during change detection."
  - "Angular profiling works exclusively in development mode."
  - Source: [angular.dev profiling with Chrome DevTools](https://angular.dev/best-practices/profiling-with-chrome-devtools)
- Angular chose `console.timeStamp` over the User Timing API (PR 60217) to avoid slowing the app. `console.timeStamp` calls do nothing when DevTools isn't recording, and User Timing "can introduce performance overhead, especially on hot paths." The authors hope frameworks will eventually enable this in production builds. — [Chrome blog: profile Angular apps](https://developer.chrome.com/blog/perf-panel-profile-angular)
- A single slow template computation or lifecycle hook can slow the whole CD pass, because Angular runs computations sequentially. — [angular.dev slow computations](https://angular.dev/best-practices/slow-computations) (via search snippet)

**React (for comparison / existing adapter)**
- React Performance Tracks use the same DevTools extensibility channel.
  - **Scheduler track:** Blocking/Transition/Suspense/Idle subtracks with Update/Render/Commit/Remaining Effects phases, plus "Cascading update" markers.
  - **Components track:** a flamegraph of render durations. Effects only appear if they are ≥0.05 ms or triggered an update.
  - **Availability:** enabled by default in dev builds. In the profiling build (`react-dom/profiling`), only Scheduler is on by default, and Components shows only `<Profiler>` subtrees unless React DevTools is installed. Off by default in production because "the profiling instrumentation ... adds some additional overhead."
  - Source: [react.dev Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)
- react-scan exposes `onCommitStart`/`onRender`/`onCommitFinish` callbacks and a `dangerouslyForceRunInProduction` option (default `false`, "not recommended"). Its README doesn't document its internals. — [react-scan README](https://github.com/aidenybai/react-scan)

**Preact**
- Preact's public `options` hooks are `vnode`, `unmount`, `diffed`, `event`, `requestAnimationFrame`, `debounceRendering`, `useDebugValue`.
  - "All of our addons like preact/hooks, preact/compat and our devtools extension are based on these callbacks."
  - Hooks must be chained (call the previous one), or DevTools/hooks break.
  - They are semver'd but lack the normal deprecation policy.
  - Source: [Preact Option Hooks](https://preactjs.com/guide/v10/options/)

**Svelte 5**
- `$inspect.trace()` (added in 5.14) must be the first statement of a function. It logs which reactive state caused an effect/derived to re-run, in development. — [svelte.dev $inspect](https://svelte.dev/docs/svelte/$inspect) (via search snippet)
- The Svelte maintainers point users to Chrome Performance traces for startup profiling. — [sveltejs/svelte issue 11576](https://fr.github.com/sveltejs/svelte/issues/11576) (via search snippet)
- Sources conflict on whether the Svelte DevTools extension supports Svelte 5: a third-party skills page says no, and a community fork claims profiling support. — [skillsmp page](https://skillsmp.com/ar/creators/dibstern/conduit/opencode-skills-svelte5-inspect); [svelte-devtools fork](https://sveltethemes.dev/damien-INNOCEAN/svelte-devtools-master)
- A community `vite-devtools-svelte` plugin adds profiling panels to Vite DevTools. It requires Vite ≥ 8 and Svelte 5 runes mode. — [vite-devtools-svelte README](https://cdn.jsdelivr.net/npm/vite-devtools-svelte@0.3.0/README.md)

**SolidJS**
- solid-devtools lets you inspect the reactivity graph and the component state and hierarchy. It is marked "early development" and is not bundled with Solid.
  - It gets Solid's DEV API through `import '@solid-devtools/debugger/setup'`.
  - `createRoot` sub-roots need their own `attachDebugger()`.
  - Solid 1.4.5 added a `_$afterCreateRoot` dev hook for auto-attaching.
  - Source: [solid-devtools README](https://github.com/thetarnav/solid-devtools/blob/main/README.md); [@solid-devtools/debugger on npm](https://npmjs.com/package/@solid-devtools/debugger)

**DevTools extensibility API (the shared channel)**
- **`performance.measure` / `performance.mark` with `detail.devtools`:**
  - Fields: `dataType` `track-entry`/`marker`, `track`, `trackGroup`, `color`, `properties`, `tooltipText`.
  - `measure` creates custom-track entries; `mark` with `dataType: 'marker'` creates Timings-track markers.
  - Custom tracks show only when "Capture settings > Show custom tracks" is enabled.
- **`console.timeStamp(label, start, end, trackName, trackGroup, color)`:**
  - Writes only to the Performance panel, not the performance timeline. So it **cannot be read by PerformanceObserver**.
  - It is pitched as minimal-overhead and suitable for hot paths and production.
- Sources: [Chrome extensibility API docs](https://developer.chrome.com/docs/devtools/performance/extension); `console.timeStamp` support arrived in Chrome 134 — [What's new in DevTools 134](https://developer.chrome.com/blog/new-in-devtools-134)

### Inferences
- **Vue adapter:** this could set `app.config.performance = true` and read the resulting `performance.mark`/`measure` entries through PerformanceObserver (`entryTypes: ['mark','measure']`). Alternatively, it could install a devtools-style hook object to receive `perf:start`/`perf:end` with component uid and type. Both are dev-only. The hook global name (`__VUE_DEVTOOLS_GLOBAL_HOOK__`) is from my prior knowledge and was not confirmed by a fetched source.
- **Angular and React tracks are invisible to an in-page overlay.** Their tracks use `console.timeStamp`, which writes only to the DevTools trace. An Angular adapter would instead need `ng.getComponent`/the `ng` global debugging APIs, the DevTools profiler protocol, or zone/`ApplicationRef.tick` wrapping. This is an inference; the exact public in-page profiler hook was not researched.
- **Preact is the easiest non-React target.** Wrapping `options.vnode`/`options.diffed` (chaining the previous handlers) gives per-component render start/end, and this is how its own devtools work.
- **Svelte and Solid have no render-level component profiler API.** Their fine-grained reactivity means there is little "component re-render" concept. Adapters should attribute at the effect/signal level, or fall back to DOM-mutation and LoAF attribution.

### Gaps
- **Qwik:** I found no sources on Qwik's devtools or profiling hooks; it was not researched within the budget.
- **Vue Vapor mode:** I found no sources on its implications for render/patch timing. My unverified expectation is that the VDOM "patch" timing loses meaning without a VDOM.
- **Vue DevTools v7/v8 timeline:** whether the Performance timeline layer still exists is unresolved; the sources conflict.
- **Angular signals / zoneless:** I found nothing on how they change the profiler output.
- **Svelte DevTools:** official Svelte 5 support is unverified.

## What framework-agnostic approaches exist, and how do RUM/APM tools attribute slow interactions to code or components?

### Takeaway
Framework-agnostic attribution today relies on the Long Animation Frames (LoAF) API's per-script data (sourceURL, function name, invoker such as element selector + event type). That data identifies scripts and handlers, not components. Component-level attribution needs framework hooks; Sentry's Vue lifecycle spans and react-scan's React commit hooks are examples.

### Cited Findings
- **LoAF script entries:**
  - `sourceURL` is the URL of the script where the long animation frame originated, and `sourceFunctionName` is the function name.
  - Invokers look like `IMG#id.onload`, `Window.requestAnimationFrame`, `Response.json.then`.
  - For slow event handlers, the invoker shows the element selector and event type.
  - Sources: [Chrome LoAF article](https://developer.chrome.com/articles/long-animation-frames); [web.dev find slow interactions in the field](https://web.dev/articles/find-slow-interactions-in-the-field)
- The web-vitals attribution build exposes `longAnimationFrameEntries` overlapping the INP interaction. — [web.dev find slow interactions in the field](https://web.dev/articles/find-slow-interactions-in-the-field)
- **Why LoAF `sourceURL` can be empty:** the spec clears it for cross-origin classic scripts without CORS (muted errors). Extension-injected scripts can't be collected. — [DebugBear: INP attribution data missing](https://debugbear.com/blog/inp-attribution-data-missing)
- **LoAF blind spots:** cross-origin iframes, workers, service workers and extension code get no script attribution. — [MDN Long animation frame timing](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/Long_animation_frame_timing)
- **Privacy:** sourceURL values can contain query parameters and full paths, so scrub them before sending to a RUM backend. — [corewebvitals.io LoAF guide](https://www.corewebvitals.io/core-web-vitals/interaction-to-next-paint/long-animation-frames-api)
- **Dynatrace RUM** exposes LoAF script fields (`invoker`, `invoker_type`, source fields) in its RUM JS API types. — [Dynatrace LoafScript](https://docs.dynatrace.com/javascriptapi/doc-latest/interfaces/Types.LoafScript.html)
- **Sentry (Vue)** uses framework lifecycle hooks, not LoAF, for component spans (see section 1). — [Sentry Vue component tracking](https://docs.sentry.io/platforms/javascript/guides/vue/features/component-tracking/)

### Inferences
- **Layered attribution for Quicktrace:**
  1. Event Timing + LoAF give framework-agnostic "which handler/script, how long, which phase (input delay / processing / presentation)".
  2. A framework adapter maps the time window to components rendered within it, using hook timestamps.
  3. A DOM MutationObserver can show *what DOM changed* during a slow frame as a last-resort, framework-free proxy for "which UI region re-rendered". It cannot measure render cost.
- **In dev builds**, LoAF sourceURLs point to unbundled per-module Vite URLs. That gives easy file-level attribution in dev that has no direct equivalent in a prod bundle without source maps. This is an inference.

### Gaps
- **Datadog, SpeedCurve, Vercel:** I did not fetch their RUM component-attribution docs within the budget; no claims are made.
- **Sentry LoAF/INP:** no Sentry-specific docs on ingesting LoAF were found.
- **OpenTelemetry browser instrumentation:** not researched; no sourced claims.
- **react-scan internals:** the README does not document the use of `__REACT_DEVTOOLS_GLOBAL_HOOK__`/bippy; this is unverified from fetched sources.

## How much do dev-mode measurements differ from production, and how should tools present or correct for that?

### Takeaway
I found no authoritative numeric multiplier for dev-vs-prod overhead for any framework. Every vendor still says framework profiling hooks are dev-only or add overhead (Vue, Angular, Svelte, React tracks). React says dev builds are "larger and slower" and StrictMode double-invokes in dev only. Lab vs field differences come from cache state, bfcache, varying LCP elements, interactions, and device/network variance; CrUX reports p75 over 28 days. Tools should label dev measurements as relative/diagnostic, recommend profiling builds plus calibrated CPU throttling, and aggregate multiple runs.

### Cited Findings
- **React dev builds:** React "includes many helpful warnings ... However, they make React larger and slower so you should make sure to use the production version when you deploy." For benchmarking, "make sure you're testing with the minified production build." This is legacy React 16 docs (older material). — [React 16 docs: Optimizing Performance](https://16.reactjs.org/docs/optimizing-performance.html)
- **StrictMode:** its double rendering / effect double-invocation checks "are development-only and do not impact the production build." — [react.dev StrictMode](https://react.dev/reference/react/StrictMode)
- **React profiling build:** `react-dom/profiling` (alias `react-dom/client` to it at build time) keeps Scheduler tracks with production-like code. Production builds disable tracks because the instrumentation adds overhead. — [react.dev Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)
- **Dev-only framework profiling:**
  - Vue: `app.config.performance` "Only works in development mode". — [Vue API](https://vuejs.org/api/application.html#app-config-performance)
  - Angular: "Angular profiling works exclusively in development mode". — [angular.dev](https://angular.dev/best-practices/profiling-with-chrome-devtools)
  - Svelte: `$inspect.trace` is dev-only (no-op in prod per a docs mirror). — [Mintlify mirror of Svelte docs](https://www.mintlify.com/sveltejs/svelte/runes/inspect)
- **Instrumentation API overhead:** the User Timing API "can introduce performance overhead, especially on hot paths", while `console.timeStamp` does nothing when DevTools isn't recording. — [Chrome blog: profile Angular apps](https://developer.chrome.com/blog/perf-panel-profile-angular)
- **CPU throttling calibration (Chrome 134):** "Calibrate..." in Performance > CPU throttling computes device-specific slowdown rates. It produces two presets that "more accurately approximate low- and mid-tier mobile devices". — [What's new in DevTools 134](https://developer.chrome.com/blog/new-in-devtools-134)
- **Lab vs field:**
  - Lab tests use a single device, network and location.
  - CrUX reports p75 over a 28-day window of real Chrome users.
  - Differences come from cold vs warm cache, bfcache restores (near-instant, field-only), LCP elements varying by viewport / personalization / A/B tests / fonts, and user interactions such as scroll and tap that lab runs don't capture.
  - A single lab run may not match field p75. Sites are advised to collect their own RUM.
  - Source: [web.dev: Why lab and field data can be different](https://web.dev/articles/lab-and-field-data-differences)
- **Vue's split:** PageSpeed Insights / WebPageTest for production load, DevTools for local dev. — [Vue performance guide](https://vuejs.org/guide/best-practices/performance)

### Inferences
- **What a dev-mode overlay like Quicktrace should do:**
  1. **Detect the build mode** (for example, React dev build markers, the Vue `__VUE_PROD_DEVTOOLS__` / dev warnings, Angular `ngDevMode`, `import.meta.env.DEV`). Show a persistent "Development build — timings inflated, use for relative comparison" badge.
  2. **Flag double-invocation** when StrictMode is active, and avoid double-counting renders.
  3. **Note the Vite dev server effect:** first-load and navigation timings include unbundled module fetch/transform cost, so load metrics (LCP/FCP) in dev are not representative. Interaction metrics are relatively more comparable, but still inflated by dev checks.
  4. **Report medians and percentiles** over repeated interactions, not single samples.
  5. **Show the CPU throttling state.**
  6. **Offer a "profile production" path**, such as `react-dom/profiling` aliasing or prod builds with source maps.

  These are inferences synthesized from the sources above; no source gave a numeric dev/prod multiplier.
- **Present field-derived thresholds (INP 200 ms, etc.) as guidance, not pass/fail, in dev.** Lab-vs-field divergence exists even for production builds, so dev-mode numbers sit two steps removed from CrUX p75.

### Gaps
- **Dev/prod overhead numbers:** I found no published, authoritative measurements of the React (or Vue/Angular) dev-vs-prod runtime overhead factor. Any number would need first-party benchmarking.
- **Tool caveat UX:** I did not find documented examples of how existing tools (react-scan, Sentry, DebugBear, Lighthouse) word dev-mode confidence warnings. Lighthouse's "variability" docs and DevTools' "unminified/dev build" warnings were not fetched.
- **Vite and source maps:** I found no sourced data on the Vite dev unbundled-module overhead or on source-map cost.
