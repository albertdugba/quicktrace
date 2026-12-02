# React profiling machinery and the tools built on it (state as of Dec 2026)

Version/date anchors (from the npm registry, checked 2026-12-01): react 19.0.0 = 2024-12-05, 19.1.0 = 2025-03-28, 19.2.0 = 2025-10-01, 19.3.0 = 2026-09-09, latest = 19.3.1 — [npm registry: react](https://registry.npmjs.org/react). bippy latest = 0.7.3 — [npm: bippy](https://www.npmjs.com/package/bippy). react-scan latest = 0.5.7 — [npm: react-scan](https://www.npmjs.com/package/react-scan). react-devtools-core latest = 8.0.0 — [npm: react-devtools-core](https://www.npmjs.com/package/react-devtools-core). babel-plugin-react-compiler latest = 1.0.0 — [npm: babel-plugin-react-compiler](https://www.npmjs.com/package/babel-plugin-react-compiler). @welldone-software/why-did-you-render latest = 10.0.1 (published 2025-01-20) — [npm: why-did-you-render](https://www.npmjs.com/package/@welldone-software/why-did-you-render). @million/lint latest = 1.0.14 (published 2024-12-11), marked "This package is no longer maintained" — [npm: @million/lint](https://www.npmjs.com/package/@million/lint).

## 1. `<Profiler>` and `onRender`: arguments, meaning, cost and build availability

### Takeaway
`onRender(id, phase, actualDuration, baseDuration, startTime, commitTime)` is the only public, supported timing API. It runs only in `__PROFILE__` builds (development, or `react-dom/profiling` in production). The same `enableProfilerTimer = __PROFILE__` flag also controls the per-fiber `actualDuration`, `selfBaseDuration` and `treeBaseDuration` fields that every devtool reads.

### Cited Findings
- Signature: `onRender(id, phase, actualDuration, baseDuration, startTime, commitTime)` — [react.dev Profiler](https://react.dev/reference/react/Profiler)
- `id`: the string id of the `<Profiler>` tree that just committed, used to tell multiple profilers apart — [react.dev Profiler](https://react.dev/reference/react/Profiler)
- `phase`: `"mount" | "update" | "nested-update"`. Mount means first render. Update means a re-render caused by props, state or hooks. — [react.dev Profiler](https://react.dev/reference/react/Profiler)
- `nested-update` is gated by the feature flag `enableProfilerNestedUpdatePhase = __PROFILE__`. The source comment says it "differentiates between an 'update' and a 'cascading-update'" (an update scheduled during commit or layout effects) — [ReactFeatureFlags.js](https://github.com/facebook/react/blob/main/packages/shared/ReactFeatureFlags.js)
- `actualDuration`: ms spent rendering the Profiler and its descendants for this update. It shows how well memoization works and should drop a lot after mount — [react.dev Profiler](https://react.dev/reference/react/Profiler)
- `baseDuration`: estimated ms to re-render the whole subtree with no optimizations, computed as "summing up the most recent render durations of each component in the tree", so a worst-case cost. Compare it with `actualDuration` to judge memoization — [react.dev Profiler](https://react.dev/reference/react/Profiler)
- `startTime`: timestamp when React began rendering this update. `commitTime`: timestamp of the commit, "shared between all profilers in a commit", so it can be used to group entries — [react.dev Profiler](https://react.dev/reference/react/Profiler)
- Cost: "Profiling adds some additional overhead, so it is disabled in the production build by default. To opt into production profiling, you need to enable a special production build with profiling enabled". Each `<Profiler>` "adds some CPU and memory overhead" — [react.dev Profiler](https://react.dev/reference/react/Profiler)
- How to get a profiling build: alias `react-dom/client` → `react-dom/profiling` at build time with a bundler alias — [react.dev Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)
- Feature flags in React source:
  - `enableProfilerTimer = __PROFILE__` ("Gather advanced timing metrics for Profiler subtrees")
  - `enableProfilerCommitHooks = __PROFILE__` ("Record durations for commit and passive effects phases")
  - `enableUpdaterTracking = __PROFILE__` ("Track which Fiber(s) schedule render work")
  - [ReactFeatureFlags.js](https://github.com/facebook/react/blob/main/packages/shared/ReactFeatureFlags.js)
- The Fiber type declares optional profiler fields `actualDuration`, `actualStartTime`, `selfBaseDuration` and `treeBaseDuration`. FiberRoot has `memoizedUpdaters: Set<Fiber>` — [ReactInternalTypes.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactInternalTypes.js)
- In a non-`__PROFILE__` build, `onCommitFiberRoot` still fires, but "every fiber's `actualDuration` is `0`" — [react-scan README (lite section)](https://github.com/aidenybai/react-scan)
- `<Profiler>`-wrapped components also show on the Components performance track in profiling builds. In dev builds every component is marked regardless — [react.dev Profiler](https://react.dev/reference/react/Profiler)

### Inferences
- Quicktrace should detect the build type before trusting timings. bippy exposes `detectReactBuildType(renderer)` and the renderer `bundleType` (0 = prod, 1 = dev). If no fiber has a `treeBaseDuration` own property, it is a non-profiling build; React DevTools uses `fiber.hasOwnProperty('treeBaseDuration')` as its "isProfilingSupported" check ([renderer.js](https://github.com/facebook/react/blob/main/packages/react-devtools-shared/src/backend/fiber/renderer.js)). In that case Quicktrace should show render counts only, not durations of 0.
- `baseDuration` and `treeBaseDuration` measure "cost if everything re-rendered". That is a useful "memoization savings" metric (`treeBaseDuration - actualDuration`).

### Gaps
- I found no official overhead figure for profiling builds versus plain production builds.

## 2. React DevTools Profiler internals

### Takeaway
DevTools installs `__REACT_DEVTOOLS_GLOBAL_HOOK__`. On each `onCommitFiberRoot`, it walks the committed tree and records `actualDuration`, self duration and `treeBaseDuration` per fiber, plus optional change descriptions, updaters, priority and effect durations. The older Timeline profiler `mark*` channel (`injectProfilingHooks`) is compiled out in current React because Performance Tracks replace it.

### Cited Findings
- Reconciler side: `onCommitRoot` calls `injectedHook.onCommitFiberRoot(rendererID, root, schedulerPriority, didError)`.
  - `didError = (root.current.flags & DidCapture) === DidCapture`.
  - The event priority is mapped to a Scheduler priority: Discrete → Immediate, Continuous → UserBlocking, Default → Normal, Idle → Idle.
  - The priority argument is passed only when `enableProfilerTimer`; otherwise it is `undefined`.
  - Other hook calls: `onScheduleFiberRoot`, `onPostCommitFiberRoot`, `onCommitFiberUnmount`, `setStrictMode`.
  - [ReactFiberDevToolsHook.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberDevToolsHook.js)
- `injectProfilingHooks(profilingHooks)` and the `mark*` functions:
  - Functions: `markCommitStarted/Stopped`, `markComponentRenderStarted/Stopped`, `markComponent{Passive,Layout}Effect{Mount,Unmount}{Started,Stopped}`, `markComponentErrored`, `markComponentSuspended`, `markLayoutEffectsStarted/Stopped`, `markPassiveEffectsStarted/Stopped`, `markRenderStarted/Yielded/Stopped`, `markRenderScheduled`.
  - Every one of them is gated on `enableSchedulingProfiler` — [ReactFiberDevToolsHook.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberDevToolsHook.js)
- In React main, `enableSchedulingProfiler = !enableComponentPerformanceTrack && __PROFILE__` and `enableComponentPerformanceTrack = true`. So the `mark*` Timeline channel is off in every build — [ReactFeatureFlags.js](https://github.com/facebook/react/blob/main/packages/shared/ReactFeatureFlags.js)
- react-scan/lite documents the same thing from the outside:
  - The `mark*` hooks "only fire in `__PROFILE__` builds of React 16.5–19.1".
  - A `profiling-hooks-status` event with `reason: "no-inject-method"` means "React 19.2+ in prod or a non-`__PROFILE__` build".
  - `injectProfilingHooks` is "a hard replace": a third-party consumer disables the DevTools Timeline Profiler while it is attached.
  - [react-scan README](https://github.com/aidenybai/react-scan); [react-scan lite typings (npm)](https://www.npmjs.com/package/react-scan?activeTab=code)
- DevTools backend per-fiber recording:
  - Self duration = `actualDuration - Σ child.actualDuration`, computed on the backend "since the immediate children may have been filtered out".
  - It stores `durations.push(id, actualDuration, selfDuration)` for every fiber where `didFiberRender(prev, next)`.
  - `treeBaseDuration` is sent as an integer in microseconds (`×1000`) through `TREE_OPERATION_UPDATE_TREE_BASE_DURATION`.
  - A source comment warns that `actualDuration` can be 0 for fibers that did work, and that for Memo it "might be greater than 0 even if we 'bailed out'".
  - [renderer.js](https://github.com/facebook/react/blob/main/packages/react-devtools-shared/src/backend/fiber/renderer.js)
- Per-commit metadata: `changeDescriptions` (Map, only when "record why each component rendered" is enabled), `priorityLevel` (formatted from the onCommitFiberRoot priority), `updaters` (fibers in `root.memoizedUpdaters`, i.e. who scheduled the update), `effectDuration`, `passiveEffectDuration` and `maxActualDuration` — [renderer.js](https://github.com/facebook/react/blob/main/packages/react-devtools-shared/src/backend/fiber/renderer.js)
- "Why did this render?" (`getChangeDescription`):
  - Class components: `{isFirstMount, props: changedKeys, state: changedKeys, context}`.
  - Function, ForwardRef and Memo components: `{isFirstMount, props: getChangedKeys(prev.memoizedProps, next.memoizedProps), context: getContextChanged, didHooksChange, hooks: changed hook indices}`, where hooks come from `inspectHooks(prevFiber)` vs `inspectHooks(nextFiber)`.
  - Host and other fiber types return `null`.
  - [renderer.js](https://github.com/facebook/react/blob/main/packages/react-devtools-shared/src/backend/fiber/renderer.js)
- The flamegraph and ranked views are built on the frontend from these `durations` (actual vs self) per commit.

### Inferences
- `inspectHooks` re-runs the component's render with a fake dispatcher, which is expensive. That is likely why "record why" is opt-in in DevTools. Quicktrace's cheaper path is to walk the `memoizedState` hook list and compare by reference, as react-scan/lite does (see section 5). The trade-off is approximate indices that also count `useMemo`/`useCallback` changes.
- `root.memoizedUpdaters` gives a free "who triggered this commit" signal in profiling builds (`enableUpdaterTracking`). Quicktrace should surface it next to "why".
- Lane and priority data: use the 3rd `onCommitFiberRoot` argument (Scheduler priority) plus `renderer.getLaneLabelMap()` (used by react-scan/lite's `includeLaneLabels`).

### Gaps
- I did not verify the exact first release that set `enableComponentPerformanceTrack = true` for stable builds. react-scan's comment implies 19.2.
- I did not read the DevTools frontend code for flamegraph/ranked chart construction.

## 3. React Performance Tracks in Chrome DevTools (React 19.2+)

### Takeaway
Since React 19.2 (2025-10-01), React writes custom tracks into the Chrome Performance panel through the DevTools extensibility API: "Scheduler ⚛" with Blocking/Transition/Suspense/Idle lanes, "Components ⚛" as a flamegraph, and Server tracks in dev only. It uses the cheap `console.timeStamp` in profiling builds and `performance.measure` with `detail.devtools` in dev, which adds changed-props details.

### Cited Findings
- 19.2 release post (2025-10-01): the Scheduler track shows work per priority ("blocking" for user interactions, "transition" for startTransition) and when an update is "blocked waiting for a different priority" or waiting for paint. The Components track shows the tree React is rendering or running effects for, with labels like "Mount" and "Blocked" — [React 19.2 blog](https://react.dev/blog/2025/10/01/react-19-2)
- Availability:
  - Scheduler: on in dev and profiling builds, off in prod.
  - Components: on in dev; in profiling builds only `<Profiler>` subtrees, or all components when React DevTools is enabled; off in prod.
  - Server Components and Server Requests tracks: "only available in development builds".
  - [react.dev Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)
- Scheduler subtracks: Blocking, Transition, Suspense, Idle. Each render pass has these phases:
  - Update (what caused it)
  - Render
  - Commit (includes layout effects)
  - Remaining Effects (passive effects, usually after paint, except after discrete events)
  - [react.dev Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)
- "Cascading update" entries flag updates scheduled during a render pass. In dev, clicking one shows the method that scheduled it — [react.dev Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)
- Components track:
  - It is a flamegraph of render durations (including descendants), plus effect durations.
  - Effects are only shown if they took 0.05 ms or more or triggered an update.
  - Markers: Mount, Unmount, Reconnect and Disconnect (`<Activity>`).
  - "Changed props" on click is dev only.
  - [react.dev Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)
- Emission details in source (`ReactFiberPerformanceTrack.js`):
  - Track names: `COMPONENTS_TRACK = 'Components ⚛'` and `LANES_TRACK_GROUP = 'Scheduler ⚛'`.
  - `supportsUserTiming` requires `enableProfilerTimer` plus `console.timeStamp`, and in DEV also `performance.measure`.
  - Production-profiling path: `console.timeStamp(name, startTime, endTime, 'Components ⚛', undefined, color)`.
  - DEV path: `performance.measure('​'+name, {start, end, detail:{devtools:{color, track, properties, tooltipText}}})`, run inside `fiber._debugTask.run(...)` (console.createTask) so the entry carries the component's async stack.
  - [ReactFiberPerformanceTrack.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberPerformanceTrack.js)
- Color encodes self time (`actualDuration - Σ children.actualDuration`):
  - < 0.5 ms → `primary-light`
  - < 10 ms → `primary`
  - < 100 ms → `primary-dark`
  - otherwise → `error`
  - Hydration uses the `tertiary-*` colors instead.
  - [ReactFiberPerformanceTrack.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberPerformanceTrack.js)
- Deep-equality heuristic in DEV:
  - React diffs `alternate.memoizedProps` vs `memoizedProps` into a "Changed Props" property list.
  - If props are deeply equal, the fiber had no own lanes scheduled, and `actualDuration > 100` ms, it colors the entry `warning` with a deep-equality tooltip.
  - This happens once per session (`alreadyWarnedForDeepEquality`).
  - [ReactFiberPerformanceTrack.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberPerformanceTrack.js)
- Chrome extensibility API:
  - `console.timeStamp(label, start?, end?, trackName?, trackGroup?, color?)` "is designed for minimal runtime overhead, making it suitable for instrumenting hot paths and production builds" and "does not add entries to the browser's internal performance timeline".
  - `performance.measure`/`mark` with `detail.devtools` (`dataType` 'track-entry'|'marker', `track`, `trackGroup`, `color`, `properties`, `tooltipText`) does record timeline entries.
  - Colors: primary/secondary/tertiary with -light/-dark variants, plus error.
  - [Chrome DevTools extensibility docs](https://developer.chrome.com/docs/devtools/performance/extension)
- A separate feature flag, `enablePerformanceIssueReporting = false`, would annotate track events with `performanceIssue` metadata (experimental, React Native first) — [ReactFeatureFlags.js](https://github.com/facebook/react/blob/main/packages/shared/ReactFeatureFlags.js)

### Inferences
- Production-profiling entries come from `console.timeStamp`, which does not create PerformanceEntries. A `PerformanceObserver` in the page therefore cannot read React's track data. Only a Performance-panel trace sees it. In DEV, `performance.measure` entries are created but cleared right away (`performance.clearMeasures(measureName)`), so observers would likely miss them too. Quicktrace must still collect from fibers through the hook; it cannot scrape the tracks.
- Quicktrace could emit its own tracks with the same API (for example "Quicktrace ⚛") so its findings line up with React's tracks in a Chrome trace. It should reuse React's self-time thresholds (0.5/10/100 ms) for consistent color semantics.

### Gaps
- I did not check whether React 19.3 (2026-09-09) changed the tracks. I also did not find which Chrome version first shipped `console.timeStamp` extensibility; the Chrome doc does not say.

## 4. Source location: `fiber._debugSource` vs React 19 `_debugStack` / owner stacks

### Takeaway
`_debugSource`, filled from Babel's `__source`, was removed in React 19 (PR #28265). Tools now parse `fiber._debugStack`, a DEV-only `Error` captured at JSX creation, and symbolicate it with source maps. Owner info comes from `_debugOwner`, and the public API is `captureOwnerStack()` (dev only).

### Cited Findings
- A React maintainer said `_debugSource` was removed in PR #28265 and that fiber internals can break between releases. The issue was closed "not planned" — [facebook/react#29092](https://github.com/facebook/react/issues/29092)
- Babel docs say the `__source`/`__self` args in `jsxDEV` "were used by older versions of React for development warnings but have been removed since React 19.2" (as summarized from search) — [Babel preset-react docs](https://babeljs.io/docs/babel-preset-react)
- Current Fiber debug fields: `_debugInfo`, `_debugOwner` (Fiber or ReactComponentInfo), `_debugStack: Error | null`, `_debugTask: ConsoleTask | null`, `_debugHookTypes` — [ReactInternalTypes.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactInternalTypes.js)
- React DevTools backend parses `fiber._debugStack` with `parseStackTrace(fiber._debugStack, 1)` for owner and source info — [renderer.js](https://github.com/facebook/react/blob/main/packages/react-devtools-shared/src/backend/fiber/renderer.js)
- `captureOwnerStack(): string | null`:
  - "Owner Stacks are only available in development", and the export is `undefined` in prod builds.
  - It returns `null` outside React-controlled code (setTimeout, after fetch, custom DOM handlers).
  - An owner stack lists only the components that created the element, unlike the component stack, which also lists parents that only forwarded it.
  - [react.dev captureOwnerStack](https://react.dev/reference/react/captureOwnerStack)
- bippy/source resolution order (`getSource`/`getRawSource`):
  1. `_debugSource` (React < 19, needs the JSX source transform)
  2. the fiber's own `_debugStack` (React 19), the exact JSX creation site
  3. an owned child's `_debugStack` bottom frame, giving the function definition location
  - It also offers `getOwnerStack`, `getParentStack`, `symbolicateStack`, `getSourceFromSourceMap` and a custom `SourceFetch`.
  - `hasDebugStack` and `getDefinitionFrameFromOwnedChild` require React 19.
  - [bippy README](https://github.com/aidenybai/bippy); [bippy 0.7.3 typings (npm)](https://www.npmjs.com/package/bippy?activeTab=code)
- bippy warns that "Production builds may omit source information" and that runtimes without `fetch` get unsymbolicated locations — [bippy README](https://github.com/aidenybai/bippy)
- react-scan/lite `includeFiberSource` returns `{fileName, lineNumber, columnNumber}` plus `ownerName` from `_debugSource` (React 16/17/18) or `_debugStack` (React 19+), "Sync, no symbolication" — [react-scan README](https://github.com/aidenybai/react-scan)

### Inferences
- `_debugStack` gives the JSX call site, meaning where the element was created, which is in the parent's file. To get "where is this component defined", use the owned-child trick (bippy's option 3) or symbolicate the function. Quicktrace's adapter needs a version branch: `_debugSource` for ≤18, and `_debugStack` + source maps for 19+. Neither works in production.

### Gaps
- I did not fetch PR #28265 itself or the React 19.1 owner-stacks release notes (the 19.1 blog URL I tried returned 404). The release that introduced `captureOwnerStack` is therefore not cited here.

## 5. react-scan, react-scan/lite, bippy, why-did-you-render, Million Lint

### Takeaway
bippy is the shared low-level layer: a fake or patched `__REACT_DEVTOOLS_GLOBAL_HOOK__` plus fiber utilities. react-scan (0.5.7) adds a visual overlay and a new headless `react-scan/lite` event stream with endpoint POSTing and LoAF pairing. why-did-you-render patches the JSX runtime for avoidable-render logging and does not support React Compiler; its repo is reportedly archived. Million Lint is deprecated on npm.

### Cited Findings
- bippy 0.7.3 core exports:
  - Hook management: `instrument({onActive, onScheduleFiberRoot, onCommitFiberRoot, onPostCommitFiberRoot, onCommitFiberUnmount})` (returns unsubscribe), `getRDTHook`, `installRDTHook`, `patchRDTHook`, `hasRDTHook`, `isRealReactDevtools`, `isReactRefresh`, `onRendererInject`, `isInstrumentationActive`.
  - Fiber walking: `traverseRenderedFibers(root, (fiber, phase: 'mount'|'update'|'unmount'))`, `traverseFiber`, `didFiberRender`.
  - Fiber identity and lookup: `getFiber`/`getFiberFromHostInstance`, `getFiberId`/`setFiberId`/`getFiberById`, `getLatestFiber`, `getDisplayName`, `getType`, `getRenderer`, `isCompositeFiber`, `isHostFiber`, `isFiberRootUnmounted`.
  - Other: `detectReactBuildType(renderer) => 'development'|'production'`, `hasMemoCache`, per-version work tag maps (`getReactWorkTags`, `reactWorkTagsByVersion`).
  - [bippy 0.7.3 typings (npm)](https://www.npmjs.com/package/bippy?activeTab=code); [bippy README](https://github.com/aidenybai/bippy)
- bippy usage notes: import it before React. `bippy/install-hook-only` installs only the hook. It also ships `inspectHooks` and `parseHookNames` in `bippy/source` — [bippy README](https://github.com/aidenybai/bippy); [bippy typings](https://www.npmjs.com/package/bippy?activeTab=code)
- bippy warnings: "This project may break production apps and cause unexpected behavior", and "uses React internals, which can change at any time". `didFiberRender` cannot tell which commit a render belongs to. The README says to reuse the same root across commits for `traverseRenderedFibers` — [bippy README](https://github.com/aidenybai/bippy)
- `secure` and `getTimings` are not among bippy 0.7.3's exported declarations. I checked the `dist/*.d.ts` of the 0.7.3 tarball — [bippy 0.7.3 package](https://www.npmjs.com/package/bippy?activeTab=code)
- react-scan positioning: no code changes, highlights components to optimize. Delivery options: script tag (`auto.global.js`), npm, CLI (`npx react-scan@latest <url>`), browser extension. Package exports include `./lite`, `./auto`, `./install-hook`, `./all-environments` and `react-component-name/*` build plugins (vite, webpack, esbuild, rspack, rolldown, rollup, astro) that add display names — [react-scan README](https://github.com/aidenybai/react-scan); [react-scan package.json (npm)](https://www.npmjs.com/package/react-scan?activeTab=code)
- `react-scan/lite`: "A tiny, UI-less entry point that taps into the same React DevTools profiling channel the Timeline Profiler uses … Pairs naturally with a `long-animation-frame` `PerformanceObserver` so you can attribute a slow LoAF to a specific component subtree" — [react-scan README](https://github.com/aidenybai/react-scan)
- lite API: `instrument({onEvent, endpoint, sessionId, includeProfilingHooks=true, recordChangeDescriptions=false, includeFiberSource=false, includeFiberIdentity=false, includeLaneLabels=true, location='ReactScanLite', maxFibersPerCommit=5000, minFiberActualDurationMs=0})`, which returns `{subscribe, stop, isActive}`. It must run before react-dom mounts, and it is SSR-safe (no-op in Node) — [react-scan README](https://github.com/aidenybai/react-scan); [lite typings](https://www.npmjs.com/package/react-scan?activeTab=code)
- Endpoint ingestion: each event is `fetch`-POSTed with `keepalive: true`, body `{sessionId, location, message, data, timestamp}` "matching the `debug-agent` ingest contract". keepalive's ~64 KB body limit means "large `tree` payloads may be silently dropped" — [lite typings](https://www.npmjs.com/package/react-scan?activeTab=code)
- lite event kinds: `renderer-injected`, `profiling-hooks-status`, `commit`, `post-commit`, `fiber-unmount`, `commit/render/layout-effects/passive-effects start/stop`, `render-yield`, `render-scheduled`, `component-render-start/stop`, `component-{layout,passive}-effect-{mount,unmount}-{start,stop}`, `state-update`, `force-update`, `component-suspended`, `component-errored` — [lite typings](https://www.npmjs.com/package/react-scan?activeTab=code)
- Each `commit` event carries:
  - `lanes`, `laneLabels`, `priorityLevel`/`priorityName`, `didError` (4th onCommitFiberRoot argument), `reactVersion`, `bundleType`.
  - `tree[]` of `{name, depth, tag, actualDuration, actualStartTime, selfBaseDuration, treeBaseDuration, fiberId?, source?, ownerName?, changeDescription?}`.
  - [lite typings](https://www.npmjs.com/package/react-scan?activeTab=code)
- lite `ChangeDescription`:
  - Fields: `{isFirstMount, props: string[]|null (reference-changed keys), state (class only), context (Object.is), hooks: number[], parent: boolean}`.
  - `hooks` is "Approximate: walks the `Hook` linked list and compares each `.memoizedState` by reference. Will report `useMemo`/`useCallback` deltas as well".
  - `parent` = "a parent fiber also rendered in this commit (signals a cascade render)".
  - [lite typings](https://www.npmjs.com/package/react-scan?activeTab=code)
- why-did-you-render:
  - It "monkey patches React to notify you about potentially avoidable re-renders" and is set up through Babel `importSource`, with its own `jsx-runtime`/`jsx-dev-runtime`.
  - Options: `trackAllPureComponents` (PureComponent and memo), `trackHooks` (default true), `trackExtraHooks` (rewrites imports), `logOnDifferentValues` (default false, so only renders with equal values are logged), `logOwnerReasons` (default true).
  - Support: tested with React 19 only (v8 branch for React 18, v7 for 16/17).
  - It "should NEVER be used in production". On React Compiler: "not tested with React Compiler at all. I believe it's completely incompatible with it."
  - The GitHub page shows the repo archived "on Nov 27, 2026" (seen in the fetched page; not independently confirmed).
  - [why-did-you-render README](https://github.com/welldone-software/why-did-you-render)
- Million Lint: the npm latest is 1.0.14 (2024-12-11), deprecated with "This package is no longer maintained" — [npm @million/lint](https://www.npmjs.com/package/@million/lint)

### Inferences
- Quicktrace's adapter overlaps a lot with react-scan/lite. Ideas worth adopting:
  - an explicit `profiling-hooks-status` / build-capability event, so "no data" is not mistaken for "idle"
  - a `parent` cascade flag in "why"
  - stable alternate-aware fiber ids
  - lane labels
  - per-commit fiber caps
  - LoAF pairing, i.e. joining commits whose `commitTime` falls in a LoAF's window
- Coexistence risk: only one consumer can own `injectProfilingHooks`. Since those hooks are dead in React 19.2+, Quicktrace should rely on `onCommitFiberRoot` and fiber fields rather than `mark*`.
- With why-did-you-render archived and Million Lint unmaintained, the "why did it render" space for React 19 plus the Compiler is under-served.

### Gaps
- Whether `secure()` and `getTimings()` were renamed or removed, and in which bippy version. My older knowledge says they existed in bippy ≤0.3/0.5, but I did not verify this here.
- What Million Lint detected (it was a compiler plugin that instrumented components); I found no current primary docs.
- I did not read the react-scan overlay's own heuristics (e.g. "unnecessary render" detection) in source.

## 6. React Compiler and re-render diagnosis

### Takeaway
React Compiler 1.0 auto-memoizes components through a per-component memo cache (`useMemoCache`, detectable with bippy's `hasMemoCache`). Compiled components re-render less, and when they do, prop-identity "why" signals are less meaningful. DevTools marks them with a ✨ badge, and `"use no memo"` opts a component out.

### Cited Findings
- The React Compiler debugging guide tells users to "Verify the component shows the ✨ badge in React DevTools". It recommends `"use no memo"` to skip compilation and isolate issues ("If the issue disappears, it's likely related to a Rules of React violation"). Memoizing differently from manual memoization can cause "effects over-firing, infinite loops, or missing updates" — [react.dev compiler debugging](https://react.dev/learn/react-compiler/debugging)
- bippy exports `hasMemoCache(fiber): boolean` for detecting compiled components; its types include `ReactMemoCache` — [bippy 0.7.3 typings](https://www.npmjs.com/package/bippy?activeTab=code)
- why-did-you-render is believed "completely incompatible" with the Compiler — [why-did-you-render README](https://github.com/welldone-software/why-did-you-render)
- eslint-plugin-react-hooks v6 ships opt-in Compiler-powered lint rules — [React 19.2 blog](https://react.dev/blog/2025/10/01/react-19-2)
- babel-plugin-react-compiler is at 1.0.0 — [npm](https://www.npmjs.com/package/babel-plugin-react-compiler)

### Inferences
- Quicktrace should tag compiled components (via `hasMemoCache`) and change its advice for them. "Wrap in memo/useMemo" makes no sense there; "unstable reference from a non-compiled parent or library" or "Rules of React bailout" fits better.
- In compiled code the memo cache lives in the hook list. Reference-comparing `memoizedState` (as react-scan/lite does) will report cache-slot changes as "hook changed", so Quicktrace should filter the memo-cache hook out.

### Gaps
- I could not find a primary source for how DevTools detects compiled components for the ✨ badge; grepping renderer.js for "forget/memoCache" found nothing. I did not verify the `react/compiler-runtime` `c()` and `useMemoCache` internals from primary docs.

## 7. Known pitfalls

### Takeaway
Timing data is wrong or missing in several common setups:
- StrictMode doubles dev renders and effects.
- Dev builds are slower and add Performance Tracks overhead.
- Non-profiling prod builds report `actualDuration` = 0.
- Production has no `_debugStack`, owner stacks or changed-props data.

### Cited Findings
- StrictMode:
  - It calls pure functions "twice in development": component bodies, `useState`/`useMemo`/`useReducer` initializers, `set` functions, and some class methods.
  - It runs "one extra setup+cleanup cycle in development for every Effect" and for every callback ref.
  - Effects re-run on mount only if StrictMode is at the root.
  - DevTools dims `console.log` from the second render and has an off-by-default suppress setting.
  - "All of these checks are development-only".
  - [react.dev StrictMode](https://react.dev/reference/react/StrictMode)
- The reconciler forwards StrictMode state to the hook through `setIsStrictModeForDevtools` → `hook.setStrictMode` — [ReactFiberDevToolsHook.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberDevToolsHook.js)
- In DEV, Performance Tracks add `performance.measure` calls with prop diffing for every rendered component (`addObjectDiffToProperties`) — [ReactFiberPerformanceTrack.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberPerformanceTrack.js)
- Profiling instrumentation "adds some additional overhead, so it is disabled in production builds by default" — [react.dev Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)
- `actualDuration` and the `mark*` hooks populate only in `__PROFILE__` builds; otherwise durations are 0 — [react-scan README](https://github.com/aidenybai/react-scan); [ReactFeatureFlags.js](https://github.com/facebook/react/blob/main/packages/shared/ReactFeatureFlags.js)
- `actualDuration` can be 0 for fibers that did work, and > 0 for Memo fibers that bailed out — [renderer.js comment](https://github.com/facebook/react/blob/main/packages/react-devtools-shared/src/backend/fiber/renderer.js)
- `keepalive` POSTs are limited to ~64 KB, so large per-commit trees get dropped — [react-scan lite typings](https://www.npmjs.com/package/react-scan?activeTab=code)

### Inferences
- Quicktrace should:
  - Call `hook.setStrictMode` (or watch it) to flag or skip the second StrictMode render invocation. It should not count it as an extra "render", since only one commit results.
  - Show a "dev build: timings inflated" badge when `bundleType === 1`.
  - Not compute self time from fibers whose `actualDuration` is 0 in non-profiling builds.

### Gaps
- I found no measured numbers for dev-vs-prod React overhead from 2024–2026 primary sources. I also did not find React-team talks (2024–2026) beyond the docs and blog cited above.
