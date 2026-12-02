# Quicktrace should become the agent's in-page perf oracle

As of December 2026, web performance diagnosis has settled on one pattern. A trace engine distills raw browser data into a small catalog of named findings. Agents get a compact index and can drill down from it, and a coding agent receives the result as a summarized prompt. Chrome DevTools' 19 Insights, Lighthouse 13's `*-insight` audits and the Chrome DevTools MCP server all run on that same engine. Quicktrace has a real opening because none of these tools does three things that a continuously running in-page tool can do. They do not capture interactions continuously, outside one recorded trace at a time. They do not join framework renders, LoAF scripts and forced reflows to original source lines. They do not verify a fix statistically before an agent declares success. Quicktrace also has five correctness problems to fix first:

- Its Event Timing threshold (40 ms) misses interactions.
- It relies on the deprecated `js-profiling` policy.
- It patches the History API, although Chromium now ships soft navigations with a `navigationId` on every entry.
- It presents dev-build React timings without build-type caveats.
- It calls two bippy functions, `secure` and `getTimings`, that the current bippy 0.7.3 no longer exports.

The highest-leverage architectural move is to expose Quicktrace's issues as page-registered tools through Chrome DevTools MCP's new third-party tools API. A standalone MCP server should come second, alongside a `verify` tool that returns improved, regressed or inconclusive with confidence intervals. The issue taxonomy should be realigned with Chrome's insight keys so that Quicktrace, DevTools, Lighthouse and agents all use the same terms.

## Chrome's insight engine is now the shared vocabulary of web performance

The biggest structural change since 2024 is consolidation. The DevTools Performance panel has two halves:

- **A live Core Web Vitals view.** It shows LCP, CLS and INP, handles soft navigations and can display CrUX field data. It runs on the bundled `web-vitals` library, which moved to v5.2.0 in Chrome 149 ([DevTools 149](https://developer.chrome.com/blog/new-in-devtools-149)).
- **An Insights sidebar.** It holds **19 named insights**, including Forced reflow, INP breakdown, LCP breakdown, Layout shift culprits, Render-blocking requests, Third parties, Optimize DOM size and Duplicated JavaScript ([Performance insights](https://developer.chrome.com/docs/performance/insights)).

**Lighthouse 13 (October 2025) deleted its legacy performance audits** and replaced them with `*-insight` audits that share the DevTools implementation. The examples are `cls-culprits-insight`, `interaction-to-next-paint-insight`, `lcp-phases-insight` and `render-blocking-insight`. Chrome's stated reason was consistency between the two tools ([Lighthouse 13.0](https://developer.chrome.com/blog/lighthouse-13-0); [moving Lighthouse to insights](https://developer.chrome.com/blog/moving-lighthouse-to-insights)). In practice a developer, a CI job and an agent now all describe performance problems in the same terms.

The insight source code shows how these findings are computed and what an in-page tool can and cannot replicate. Every insight resolves to a model with `insightKey`, `state` (`pass`/`fail`/`informative`), `relatedEvents` and overlays.

**Forced reflow** has no threshold. It fails if any forced reflow exists. It walks the call tree up to a `FunctionCall` with a call frame and aggregates per-frame time keyed by `scriptId:line:column`, not by original source ([ForcedReflow.ts](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/models/trace/insights/ForcedReflow.ts)).

**INP breakdown** works on deduplicated interactions. It approximates the high percentile as index `min(9, floor(n/50))` over the worst interactions and splits each one into input delay, processing and presentation delay ([INPBreakdown.ts](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/models/trace/insights/INPBreakdown.ts)).

Quicktrace cannot read trace events from inside the page, so its inputs will always be PerformanceObserver entries rather than `Layout` and `FunctionCall` events. Its output can still use the same keys and states. And because DevTools attributes forced reflows to raw script positions, **Quicktrace's source-mapped stacks already exceed what the Forced reflow insight shows**.

Measurement conditions are now treated as part of the result. Since Chrome 134, DevTools can calibrate CPU throttling against the developer's own machine. It produces "low-tier" and "mid-tier" mobile presets (3.7x on one author's machine), and it records the emulation settings used for each trace. It also ranks insights by which CrUX p75 metric is failing and warns when local numbers diverge from field data ([DevTools grounded in real-world data](https://developer.chrome.com/blog/devtools-grounded-real-world)). Chrome also says plainly that throttling cannot simulate disk speed, memory bandwidth, thermal limits or GPU work ([same](https://developer.chrome.com/blog/devtools-grounded-real-world)). Every Quicktrace issue should therefore record the conditions it was captured under.

The DevTools extensibility API lets pages write custom tracks into a Performance-panel recording, and it gives Quicktrace a cheap way to appear inside Chrome traces. There are two methods ([extensibility API](https://developer.chrome.com/docs/devtools/performance/extension)):

| Method | Overhead | Where entries appear | Visible to a PerformanceObserver? |
|---|---|---|---|
| `console.timeStamp(label, start, end, track, trackGroup, color)` | Designed to be minimal, even in production | Performance panel only | No |
| `performance.measure` / `mark` with `detail.devtools` | Higher | Performance panel and the performance timeline | Yes |

React 19.2 and Angular 20 both use this channel: React for its "Scheduler ⚛" and "Components ⚛" tracks, Angular for its "🅰️ Angular" track ([React Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks); [Angular profiling](https://angular.dev/best-practices/profiling-with-chrome-devtools)). Angular deliberately picked `console.timeStamp` because User Timing "can introduce performance overhead, especially on hot paths" ([Chrome blog: profile Angular apps](https://developer.chrome.com/blog/perf-panel-profile-angular)). This has two consequences:

- **Quicktrace cannot scrape React's or Angular's tracks from inside the page.** It must keep collecting data through framework hooks.
- **Quicktrace can emit its own "Quicktrace" track.** Any trace recorded through DevTools or the DevTools MCP server would then show Quicktrace issues lined up with React's scheduler lanes.

## Browser APIs moved under Quicktrace's feet in 2025–2026

Several of the primitives Quicktrace relies on changed recently, and some of its current settings are now wrong.

### Event Timing

**Event Timing is cross-engine** since Safari 26.2 shipped it on December 12, 2025. The engines still disagree on where an interaction ends: Chrome measures to `presentationTime`, while Firefox and Safari stop at the earlier `paintTime` ([web.dev Baseline post](https://web.dev/blog/lcp-and-inp-are-now-baseline-newly-available)). A Safari INP value is therefore not directly comparable to a Chrome one.

The spec clamps `durationThreshold` to a **minimum of 16 ms**, rounds `duration` to 8 ms, and adds a `targetSelector` attribute. That attribute avoids holding detached DOM nodes alive ([Event Timing spec](https://w3c.github.io/event-timing/)). INP itself has these rules ([web.dev INP](https://web.dev/articles/inp)):

- Group events by `interactionId` and take the longest event in each group.
- Ignore one worst interaction per 50 interactions.
- Report when the page becomes hidden.
- Reset on bfcache restore.

**Quicktrace's `durationThreshold: 40` is a real defect.** Interactions between 16 and 40 ms never reach its timeline, so every reconstruction of the per-interaction worst-N list and every input-delay breakdown is built on censored data.

### Long Animation Frames

**LoAF has become much richer** in the April 2026 Working Draft ([LoAF spec](https://w3c.github.io/long-animation-frames/); [W3C TR](https://www.w3.org/TR/2026/WD-long-animation-frames-20260428/)):

- Frames gained `styleDuration` and `layoutDuration`.
- Each script entry now carries `forcedStyleDuration`, `forcedLayoutDuration`, `sourceLine`, `sourceColumn`, `executionStart` and `windowAttribution`.
- `blockingDuration` folds rendering time into the longest task.

This partly overlaps Quicktrace's most expensive feature, the wrapping of `offsetWidth`, `getBoundingClientRect` and similar layout reads. The two sources give different information:

- LoAF reports **how much forced layout time** each script caused, at near-zero cost, but without a stack.
- Quicktrace's wrappers report **which line** caused it, at a per-call cost.

The right design uses LoAF's forced-layout durations as the cheap always-on detector, and runs stack-capturing wrappers only when a frame exceeds budget or the user is in a focused capture.

Caveats:

- LoAF lists only scripts over 5 ms.
- It strips function names and positions from cross-origin scripts.
- It is still **unsupported in Firefox and Safari** ([web-features](https://web-platform-dx.github.io/web-features-explorer/features/long-animation-frames)).

Time LoAF cannot attribute should be shown as "unattributed", not silently dropped. The web-vitals attribution build already reports `totalUnattributedDuration` and clips each script's time into the input-delay, processing or presentation subpart ([web-vitals README](https://github.com/GoogleChrome/web-vitals)).

### Soft navigations

**Soft navigations are shipping.** The final origin trial ran in Chrome 147–149, and an Intent to Ship enabled for all users was posted June 23, 2026 ([final OT](https://developer.chrome.com/blog/final-soft-navigations-origin-trial); [blink-dev I2S](https://groups.google.com/a/chromium.org/g/blink-dev/c/BfSsaY2b_y8/m/ioItMWpYAgAJ)). Each `soft-navigation` entry carries the triggering `interactionId`, a `navigationId` and soft-FCP paint timing. A `navigationId` is also stamped on `largest-contentful-paint`, `event`, `layout-shift` and the new `interaction-contentful-paint` entries. Per-route LCP, INP and CLS therefore come straight from the browser's own heuristic. That heuristic is an interaction, then a contentful paint, then a URL change, and `replaceState` now counts. web-vitals v6 enables this with `reportSoftNavs: true` on Chromium 151+ ([web-vitals README](https://github.com/GoogleChrome/web-vitals)). I found no Chrome release note confirming the stable milestone; the 151 figure comes from web-vitals.

Quicktrace's `pushState`/`replaceState` patching should become the fallback, labeled as an approximation. It also fires on URL changes that the browser would not count as navigations, so it should not be the primary source.

### JS Self-Profiling

**JS Self-Profiling remains a Chromium-only WICG draft.** The spec now prefers Document-Policy `js-profiling-mode` (`eager` or `lazy`) and keeps the boolean `js-profiling` only as a deprecated fallback ([spec](https://wicg.github.io/js-self-profiling/)).

| Property | Value | Source |
|---|---|---|
| Real sample-interval floor, Windows | **16 ms**, even when 1 ms is requested | [NicJ](https://nicj.net/js-self-profiling-api-in-practice/) |
| Real sample-interval floor, Mac / Linux / Android | **10 ms** | [NicJ](https://nicj.net/js-self-profiling-api-in-practice/) |
| Cross-origin scripts | Excluded, even with CORS | [spec](https://wicg.github.io/js-self-profiling/) |
| Markers without cross-origin isolation | Only `style` and `layout` | [spec](https://wicg.github.io/js-self-profiling/) |

A 10–16 ms sampler cannot resolve sub-frame hot paths. Its "hot frames" are statistically meaningful only when aggregated across many long frames. The overlay should therefore show the effective interval, measured from deltas between sample timestamps, and the sample count behind each hot frame. Quicktrace's Vite plugin should emit `js-profiling-mode` alongside the legacy header.

### web-vitals

**web-vitals is at v6.2.3** (October 2026). v6.0.0 added soft navigations and changed `includeProcessedEventEntries` to default false. v6.2.2 and v6.2.3 fixed INP and LoAF memory leaks and negative durations ([CHANGELOG](https://raw.githubusercontent.com/GoogleChrome/web-vitals/main/CHANGELOG.md)). The leak fixes matter most for an overlay that stays open for hours.

### Cross-browser coverage

CLS is still Chromium-only ([web.dev CLS](https://web.dev/articles/cls)). In Safari and Firefox it should read "N/A", not 0.

The Container Timing origin trial (Chrome 148–153) would let Quicktrace time whole component subtrees by their paint ([Chrome blog](https://developer.chrome.com/blog/container-timing-origin-trial)). It is not ready to depend on.

## React's profiling data is richer than Quicktrace uses, and more fragile than it assumes

### Where the timings come from

The only public timing API is `<Profiler onRender>`, which reports these values ([react.dev Profiler](https://react.dev/reference/react/Profiler)):

- `actualDuration`
- `baseDuration`
- `phase` (`mount`, `update` or `nested-update`)
- `startTime`
- `commitTime`

Everything devtools read comes from the same `__PROFILE__`-gated fields: `actualDuration`, `selfBaseDuration` and `treeBaseDuration` on each fiber, plus `memoizedUpdaters` on the root ([ReactFeatureFlags.js](https://github.com/facebook/react/blob/main/packages/shared/ReactFeatureFlags.js); [ReactInternalTypes.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactInternalTypes.js)). **In an ordinary production build, `onCommitFiberRoot` still fires but every `actualDuration` is 0** ([react-scan README](https://github.com/aidenybai/react-scan)).

React DevTools decides whether profiling is supported with `fiber.hasOwnProperty('treeBaseDuration')`. For each fiber that rendered, it computes self time as `actualDuration − Σ child.actualDuration`. Its own source warns that `actualDuration` can be 0 for fibers that did work, and above 0 for Memo fibers that bailed out ([renderer.js](https://github.com/facebook/react/blob/main/packages/react-devtools-shared/src/backend/fiber/renderer.js)).

Quicktrace's React adapter needs a capability check that switches to "render counts only" mode when these fields are missing. Otherwise a prod-like build reads as "all components render in 0 ms", which looks like success.

### Signals Quicktrace does not use yet

DevTools records three per-commit signals that Quicktrace's issue model lacks ([renderer.js](https://github.com/facebook/react/blob/main/packages/react-devtools-shared/src/backend/fiber/renderer.js); [ReactFiberDevToolsHook.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberDevToolsHook.js)):

- **Updaters**: which fibers scheduled the update, from `root.memoizedUpdaters`.
- **Priority**: the Scheduler priority passed as the third `onCommitFiberRoot` argument.
- **Change descriptions**: which props keys changed, whether context changed, and which hook indices changed.

React 19.2's Performance Tracks add "Cascading update" markers for updates scheduled during a render pass. The `nested-update` phase identifies updates scheduled in layout effects ([React Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)).

Cascading updates and the updater that triggered them are exactly the causal information an agent needs. "Header re-rendered 14 times" is far less useful than "`useLayoutEffect` in `Header` set state, causing a second synchronous commit of 38 ms".

The cheap way to compute "why" is react-scan/lite's method. It reference-compares each hook's `memoizedState` along the linked list and flags `parent: true` when a parent also rendered in the same commit. This avoids DevTools' expensive `inspectHooks` re-render. The cost is that `useMemo` and `useCallback` changes also show up as hook changes ([react-scan lite typings](https://www.npmjs.com/package/react-scan?activeTab=code)).

### Source locations in React 19

Source locations broke in React 19. `_debugSource` was removed (PR #28265, [facebook/react#29092](https://github.com/facebook/react/issues/29092)). Tools now parse `fiber._debugStack`, an `Error` captured at JSX creation in development builds only, and symbolicate it with source maps. That stack points to **where the element was created**, which is in the parent's file. To find **where the component is defined**, bippy reads an owned child's `_debugStack` bottom frame ([bippy README](https://github.com/aidenybai/bippy)).

`captureOwnerStack()` is the public dev-only API. It returns `null` outside React-controlled code, such as setTimeout callbacks or code after a fetch ([react.dev captureOwnerStack](https://react.dev/reference/react/captureOwnerStack)).

Quicktrace's component registry from its Vite plugin is a strong complement here. It can answer "is this app code or library code" even when stacks are missing.

### React Compiler

React Compiler 1.0 changes what good advice looks like. Compiled components carry a memo cache that bippy can detect with `hasMemoCache` ([bippy typings](https://www.npmjs.com/package/bippy?activeTab=code)). For those components, "wrap it in `useMemo`" is wrong advice. The likely causes are different: an unstable reference from an uncompiled parent or library, or a Rules-of-React bailout, which can be checked with `"use no memo"` ([React Compiler debugging](https://react.dev/learn/react-compiler/debugging)). The memo-cache hook will also show up as a changed hook in naive reference diffs, so it must be filtered out.

The tooling around this is thin:

- why-did-you-render says it is likely "completely incompatible" with the Compiler, and its repo appears archived ([README](https://github.com/welldone-software/why-did-you-render)).
- Million Lint is deprecated on npm ([npm](https://www.npmjs.com/package/@million/lint)).

**Compiler-aware "why did this render" is an under-served niche** that Quicktrace can own.

### The bippy dependency

**bippy 0.7.3's type declarations do not export `secure` or `getTimings`**, and Quicktrace currently depends on both ([bippy 0.7.3 package](https://www.npmjs.com/package/bippy?activeTab=code)). The research did not determine when they were removed or renamed. Either Quicktrace is pinned to an older bippy, which blocks upgrades and React 19.x fixes, or it will break on upgrade. bippy's own README warns that it "may break production apps" and uses internals that "can change at any time" ([bippy README](https://github.com/aidenybai/bippy)). The adapter should therefore:

- compute timings itself from `actualDuration` and `selfBaseDuration`, using the DevTools self-time formula;
- wrap hook installation in its own error isolation;
- pin bippy behind a thin internal interface, so that a future migration is a single-file change.

### Pitfalls in dev builds

StrictMode double-invokes component bodies and effect setup in development, and React forwards that state to the hook through `setStrictMode` ([react.dev StrictMode](https://react.dev/reference/react/StrictMode); [ReactFiberDevToolsHook.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberDevToolsHook.js)). The second invocation produces no extra commit, so Quicktrace must not count it as an extra render.

The dev build's own Performance Tracks run `performance.measure` with prop diffing for every rendered component ([ReactFiberPerformanceTrack.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberPerformanceTrack.js)). Dev-mode timings therefore include React's own instrumentation cost.

## Other frameworks and the dev-versus-production accuracy problem

### Hooks in other frameworks

Being framework-agnostic is realistic, but each adapter gets data of a different quality:

| Framework | What it exposes | Adapter difficulty |
|---|---|---|
| **Preact** | Public, semver'd `options` hooks (`vnode`, `diffed`, `unmount` and others). Preact's own devtools are built on them, and handlers must be chained ([Preact options](https://preactjs.com/guide/v10/options/)). | Easiest second adapter |
| **Vue** | `app.config.performance` writes dev-only `performance.mark` timings for init, compile, render and patch, which a PerformanceObserver can read ([Vue API](https://vuejs.org/api/application.html#app-config-performance)). Core also emits `perf:start`/`perf:end` with component uid through a buffered devtools emitter ([devtools.ts](https://raw.githubusercontent.com/vuejs/core/main/packages/runtime-core/src/devtools.ts)). | Moderate |
| **Angular** | A rich track of change-detection passes, lifecycle hooks and template execution, written through `console.timeStamp` in dev mode only ([angular.dev](https://angular.dev/best-practices/profiling-with-chrome-devtools)). It is invisible to in-page code. | Hard: an adapter would have to wrap `ApplicationRef.tick` or use `ng` debugging globals, which the research did not verify |
| **Svelte 5 / Solid** | No component-render profiler at all. `$inspect.trace` and solid-devtools trace reactivity, not render cost ([svelte.dev](https://svelte.dev/docs/svelte/$inspect); [solid-devtools](https://github.com/thetarnav/solid-devtools/blob/main/README.md)). | Attribute at the effect or signal level, or fall back to LoAF scripts plus DOM-mutation regions |

This means Quicktrace's core must not assume a "component render" exists. The universal unit of blame should be the **slow frame or slow interaction**: Event Timing plus LoAF, split into phases, joined to source-mapped scripts. Framework adapters then add component-level detail to that frame when they can. This is also how RUM vendors attribute slow interactions. LoAF script invokers such as `IMG#id.onload` identify handlers, not components, and component-level spans need framework hooks, as Sentry's Vue lifecycle spans show ([web.dev field INP](https://web.dev/articles/find-slow-interactions-in-the-field); [Sentry Vue](https://docs.sentry.io/platforms/javascript/guides/vue/features/component-tracking/)).

### Dev versus production accuracy

**No authoritative dev-to-prod overhead multiplier exists for any framework.** The research found none for React, Vue or Angular. All three vendors say their profiling hooks are dev-only or add overhead. React's guidance is that dev builds are "larger and slower" and that benchmarks should use production builds ([React 16 docs](https://16.reactjs.org/docs/optimizing-performance.html); [Vue](https://vuejs.org/api/application.html#app-config-performance); [Angular](https://angular.dev/best-practices/profiling-with-chrome-devtools)).

Even production lab runs differ from CrUX p75. The causes are cache state, bfcache, LCP elements that vary by viewport, and real user interactions ([web.dev lab vs field](https://web.dev/articles/lab-and-field-data-differences)). A dev-mode overlay is two steps removed from field truth. On a Vite dev server, load metrics are distorted by unbundled module fetches; this is an inference, since no source quantified it. Interaction metrics in dev keep more relative meaning.

The honest presentation for Quicktrace:

- Show a persistent build badge (development, profiling or production).
- Show the throttling state.
- Report medians over repeated interactions, not single samples.
- Treat field thresholds such as INP ≤ 200 ms as guidance in dev, not pass/fail.
- Offer a documented "profile production" path: alias `react-dom/client` to `react-dom/profiling` and ship source maps ([React Performance Tracks](https://react.dev/reference/dev-tools/react-performance-tracks)).

## Agents need compact, verifiable, page-native performance tools

### What already exists

**Chrome DevTools MCP is the reference agent perf tool**, with about 60k GitHub stars and 63 tools ([README](https://github.com/ChromeDevTools/chrome-devtools-mcp); [tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)). Its performance workflow:

1. `performance_start_trace` (with `reload`, `ignoreCache` and an optional raw-trace `filePath`) returns a summary listing "insight sets".
2. `performance_analyze_insight(insightSetId, insightName)` drills into one insight.
3. `emulate` sets CPU and network throttling.

Its `lighthouse_audit` tool explicitly excludes performance. Paul Irish explained why summarization is essential: a single trace was about 15 million lines, and "you can't just dump 15 million lines into a context window" ([WorkOS writeup](https://workos.com/blog/chrome-devtools-bringing-browser-state-to-your-coding-agent)).

Practitioners report further problems ([PerfPlanet, Dallacqua](https://calendar.perfplanet.com/2025/teaching-agents-about-performance-insights/)):

- Quality degrades "before the window is half full".
- LLMs guess at the hidden meanings of event attributes and are confidently wrong.
- Free-form tool calling is unreliable, and fixed workflows with only task-relevant tools active work better.

Playwright now steers coding agents toward its CLI plus skills, because MCP tool schemas cost tokens ([playwright-mcp README](https://github.com/microsoft/playwright-mcp)).

### The most important development for Quicktrace

**The third-party developer tools API, published June 18, 2026**, lets a page register its own agent tools with DevTools MCP ([Chrome blog](https://developer.chrome.com/blog/devtools-for-agents-3p-tools)). The mechanism:

- DevTools MCP dispatches a `devtoolstooldiscovery` event on navigation.
- The page answers with `event.respondWith()`, passing a tool group whose tools have JSON-Schema inputs and an `execute` function that runs in the page.
- Agents call these tools through `list_3p_developer_tools` and `execute_3p_developer_tool`.
- DOM elements returned by a tool map to the same UIDs as `take_snapshot`, so the agent can act on them.

The API is experimental and requires the `--categoryExperimentalThirdParty` flag. Angular already ships Signal Graph and DI Graph tools through it. React ships `react-devtools-cdt-mcp`, an in-page library with these tools ([react.dev](https://react.dev/reference/dev-tools/react-devtools-cdt-mcp)):

- `react_start_profiling`, `react_stop_profiling`
- `react_get_trace_overview`, `react_get_commit_report`
- `react_get_component_source`, `react_get_owner_stack`

This is the most direct route into the most popular agent browser tool, and it needs no extra process. Quicktrace would supply the frame, interaction and source-mapped analysis next to DevTools' trace insights. It would also overlap with React's own tools and compete with them.

### Verification is the unmet need

**No agent tool verifies a fix statistically.** The DevTools MCP loop of trace, edit, re-trace is anecdotal. The rigorous methods all sit outside agent tooling:

- **Lighthouse:** "the median of 5 runs is twice as stable as 1" ([variability.md](https://github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md)).
- **Tachometer:** at least 50 round-robin samples, auto-sampling until a 95% confidence interval on the difference resolves, and a faster, slower or ambiguous verdict ([tachometer](https://github.com/google/tachometer)).
- **Lighthouse CI:** defaults to 3 runs with *optimistic* aggregation ([LHCI config](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md)), so a passing check does not prove a fix.

Quicktrace sees every interaction continuously, so it is well placed to offer `verify`. That tool would replay or wait for N repetitions of the same interaction before and after a change, then return a delta with a confidence interval and a verdict.

### Guardrails for agent prompts

Agents need explicit rules in the prompt. Vercel's `react-best-practices` skill orders fixes by impact: waterfalls and bundle size first (Critical), re-render optimization in the middle (Medium), micro-optimizations last ([vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)). Reflexive memoization is a widely documented anti-pattern ([TkDodo](https://tkdodo.eu/the-useless-use-callback); [react.dev useMemo](https://zh-hant.react.dev/reference/react/useMemo)), although I found no rigorous study of how often agents fall into it. Quicktrace's copy-to-AI prompt should encode these rules:

- measure first;
- work on one issue per session;
- add no `memo`, `useMemo` or `useCallback` unless a commit report shows the wasted render and its cost;
- preserve behavior;
- re-verify after the change.

### Privacy

Every comparable tool disclaims being a security boundary:

- DevTools MCP sends trace URLs to CrUX and collects usage statistics by default ([README](https://github.com/ChromeDevTools/chrome-devtools-mcp)).
- The third-party tools API describes no access-control model beyond schema validation ([Chrome blog](https://developer.chrome.com/blog/devtools-for-agents-3p-tools)).
- React's agent tools expose props and hook state ([react.dev](https://react.dev/reference/dev-tools/react-devtools-cdt-mcp)).
- LoAF `sourceURL` values can carry query strings ([corewebvitals.io](https://www.corewebvitals.io/core-web-vitals/interaction-to-next-paint/long-animation-frames-api)).

Quicktrace can set itself apart by being fully local and redacting by default.

## Conclusion and prioritized recommendations

Most of Quicktrace's value will not come from capturing more signals. It comes from being the layer that joins the signals: an interaction's phases, the LoAF scripts inside it, the forced layouts within those scripts, the framework commits in the same window, and the original source lines. It should also stay honest about which build and conditions produced the numbers, and present the result in the vocabulary agents already learn from DevTools. Chrome has made trace summarization a commodity, but it attributes forced reflows to raw script positions, works on one trace at a time and leaves verification to the agent. React's agent tools report renders without the frame or interaction context. A continuously running, source-mapped tool that can confirm a fix with a confidence interval has no direct equivalent today. The largest risk is fragility: React internals, bippy's API and experimental Chrome APIs all moved in the last year. Version-detecting adapters and explicit capability reporting are a product requirement, not polish.

| Priority | Recommendation | Why (evidence above) |
|---|---|---|
| **P0: correctness** | Lower Event Timing `durationThreshold` to 16, also observe `first-input`, group by `interactionId`, use `targetSelector` where available, and compute INP with the "skip 1 per 50" rule (`min(9, floor(n/50))` over a worst-10 list). Label the browser on INP values, since Chrome ends at `presentationTime` and Safari/Firefox at `paintTime`. | A 40 ms threshold drops interactions; INP is now cross-engine but not like-for-like |
| **P0** | Remove the dependency on bippy `secure` and `getTimings`. Compute self time and total time from fiber fields (`actualDuration − Σ child.actualDuration`) behind an internal adapter interface. Upgrade to bippy 0.7.x. | Neither function is exported in 0.7.3 |
| **P0** | Add a build-capability probe: React `bundleType`, the `treeBaseDuration` own-property check, StrictMode through `setStrictMode`, and Vite `DEV`. Emit an explicit capability event, switch to counts-only when durations are 0, never count StrictMode double renders, and show a persistent "dev build: relative timings" badge. | Prod builds report 0 ms; dev inflates timings by an unknown amount |
| **P0** | Upgrade web-vitals to ≥6.2.3 (pass `includeProcessedEventEntries: true` if needed) and emit `Document-Policy: js-profiling-mode=lazy` alongside the legacy `js-profiling`. Display the effective sample interval and sample counts. | Memory-leak fixes for a long-lived overlay; deprecated policy; 10–16 ms sampling floor |
| **P1: attribution** | Make the slow interaction or frame the core issue unit. Join Event Timing, LoAF scripts (clipped to input delay, processing and presentation, as web-vitals does), JS-profiler samples and framework commits by time window. Show unattributed time explicitly. | Framework-agnostic attribution; matches the DevTools INP breakdown |
| **P1** | Use LoAF `forcedStyleDuration`/`forcedLayoutDuration`, `sourceLine`/`sourceColumn`, `styleDuration`/`layoutDuration` and `windowAttribution` as the always-on forced-reflow detector. Turn on stack-capturing layout-read wrappers only during focused capture or after a budget breach. | Cuts overhead while keeping Quicktrace's source-line advantage |
| **P1** | Replace History API patching with `soft-navigation` and `interaction-contentful-paint` observers, bucketing all entries by `navigationId`. Keep the patch as a labeled fallback. | Soft navigations ship in Chromium; per-route metrics come straight from the browser |
| **P1** | Enrich React issues with updaters (`memoizedUpdaters`), cascading and `nested-update` commits, lane and priority labels, cheap hook-level "why" with a `parent` cascade flag, React 19 `_debugStack` source resolution (definition site through the owned child), and a Compiler tag (`hasMemoCache`) that changes the advice. | Causal data agents need; why-did-you-render is dead and the Compiler has no "why" tool |
| **P1** | Rename the issue taxonomy to Chrome insight keys and states (`ForcedReflow`, `INPBreakdown`, `CLSCulprits`, `LCPBreakdown`, `pass`/`fail`/`informative`), and add Quicktrace-specific kinds (`WastedRender`, `CascadingUpdate`) on top. | One vocabulary across DevTools, Lighthouse 13, DevTools MCP and agents |
| **P1** | Write Quicktrace issues to a "Quicktrace" custom track with `console.timeStamp`, reusing React's self-time color bands (<0.5, <10, <100 ms). | Issues appear in any DevTools or MCP-recorded trace at negligible cost |
| **P2: agent integration** | Ship `quicktrace/register`, which answers `devtoolstooldiscovery` with about 5 tools: `quicktrace_list_issues` (compact index under a fixed token budget: id, kind, severity, ms impact, `file:line`), `quicktrace_get_issue(id)` (phase breakdown, scripts, commits, stack, measurement conditions, a field glossary), `quicktrace_start_capture`/`stop_capture`, and `quicktrace_verify`. Return DOM elements so they map to snapshot UIDs. | Reaches DevTools MCP agents with no extra process; mirrors React's and Angular's approach |
| **P2** | Build the standalone MCP server as a thin localhost bridge (origin-checked WebSocket) that exposes the same 5 tools for agents without DevTools MCP. Also ship a CLI and skill, since Playwright and DevTools both favor CLI plus skills to save tokens. Write a `quicktrace-report.json` for CI to diff. | Covers non-Chrome-MCP agents and CI |
| **P2** | Implement `verify`: run N repetitions (default 10, more until the result resolves), report the median, p75 and a 95% CI of the delta, and return `improved`/`regressed`/`inconclusive` together with the throttling and build context. | No agent tool verifies fixes; the tachometer and Lighthouse variability evidence supports this design |
| **P2** | Rewrite the copy-to-AI prompt as a guarded workflow: one issue, baseline numbers and conditions, ranked hypotheses, "no memoization without commit-report evidence", Compiler-aware advice, behavior preservation, and a closing "run quicktrace_verify" step. Offer summarized and verbatim variants, as Chrome's "Copy to coding agent" does. | Documented agent failure modes; Chrome's own handoff pattern |
| **P2** | Redact by default (query strings, fragments, token-like strings, emails, text content), leave props and state out unless the user opts in, keep agent output dev-only, and send no network calls to third parties. | Every peer tool leaks by default; a clear differentiator |
| **P3: reach** | Add a Preact adapter (`options` hooks) next, then Vue (perf marks plus the devtools emitter). Treat Svelte and Solid at the effect level, with LoAF and DOM-mutation fallbacks. Hide CLS and LoAF-dependent views in Firefox and Safari instead of showing zeros. Track Container Timing for future subtree paint timing. | Adapter difficulty and browser coverage as documented |
