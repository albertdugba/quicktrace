# Chrome DevTools performance tooling, Lighthouse, and the Chrome DevTools MCP server (as of Dec 2026)

## Performance panel today: live metrics view and Insights sidebar

### Takeaway
The Performance panel has two halves. One is a live CWV view (LCP/CLS/INP, soft-nav aware, with CrUX field data and throttling recommendations). The other is an Insights sidebar of 19 named insights computed from the trace. These are the same insights Lighthouse now reports as audits, so the insight catalog works as a de facto standard for Quicktrace's issue taxonomy.

### Cited Findings
- The live metrics view opens by default in the Performance panel and shows LCP, CLS and INP. These update as the user interacts and navigates, including client-side soft navigations, which get a "SOFT NAV" badge — [DevTools Performance reference](https://developer.chrome.com/docs/devtools/performance/reference)
- The live view can show CrUX field data (origin or URL, desktop or mobile). It has Interactions and Layout shifts panels, plus an environment-settings panel that recommends device, CPU and network throttling from CrUX — [Performance reference](https://developer.chrome.com/docs/devtools/performance/reference)
- With field data enabled, DevTools suggests throttling based on the 75th percentile of CrUX users. It warns when local metrics diverge from field data, and it ranks Insights by p75 CWV (for example, INP insights come first when INP is poor) — [More accurate DevTools performance debugging using real-world data, Apr 4 2025](https://developer.chrome.com/blog/devtools-grounded-real-world)
- Chrome 149 (Jun 2 2026): Live Metrics stays tied to the primary frame's execution context, so iframes no longer reset metrics. The bundled `web-vitals` library moved to v5.2.0, which fixes INP-monitoring memory leaks — [What's new in DevTools 149](https://developer.chrome.com/blog/new-in-devtools-149). Inference: the live view is built on the `web-vitals` library.
- Chrome 151 (Jul 28 2026) added Soft FCP timeline markers alongside Soft LCP and Soft Navigation markers — [What's new in DevTools 151](https://developer.chrome.com/blog/new-in-devtools-151)
- The Insights tab mirrors the insights in Lighthouse. Passed insights collapse at the bottom, and hovering or clicking an insight highlights the related trace events — [Performance reference](https://developer.chrome.com/docs/devtools/performance/reference)
- The full list of 19 insights: CSS selector costs; Declare a character encoding; Document request latency; Duplicated JavaScript; Font display; Forced reflow; Improve image delivery (AVIF/WebP, sizing); INP breakdown; Layout shift culprits; LCP breakdown; LCP request discovery; Legacy JavaScript; Modern HTTP (HTTP/2/3); Network dependency tree; Optimize DOM size; Optimize viewport for mobile (300 ms tap delay); Render-blocking requests; Third parties; Use efficient cache lifetimes — [Performance insights docs](https://developer.chrome.com/docs/performance/insights)
- Chrome 145 (Feb 11 2026) added a "Render blocking" column to the Network panel — [What's new in DevTools 145 (via search summary)](https://developer.chrome.com/blog/new-in-devtools-145)
- Chrome 150 (Jun 30 2026) added CrUX deviceScope support in formatters and horizontal scrolling in Call Tree tables — [What's new in DevTools 150 (via search summary)](https://developer.chrome.com/blog/new-in-devtools-150)

#### How insights are computed (from devtools-frontend source)
- Insights live in `front_end/models/trace/insights/*.ts`. Each one finalizes to a model with `insightKey`, `title`, `description`, `docs`, `category`, `state` (`pass`/`fail`/`informative`), `relatedEvents`, and overlays that highlight events on the timeline — [ForcedReflow.ts](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/models/trace/insights/ForcedReflow.ts); [INPBreakdown.ts](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/models/trace/insights/INPBreakdown.ts)
- **Forced reflow:**
  - Input: the trace engine's `Warnings.perWarning.get('FORCED_REFLOW')` events, filtered to the current frame and time bounds. The warning itself is generated in a separate handler.
  - Attribution: for each event, the code walks up the renderer tree. It records profile-call ancestors and stops at a `FunctionCall` that carries a call frame. The "bottom" frame comes from `StackTraceForEvent` (falling back to the top call frame in the event payload).
  - Grouping: frames are keyed by `scriptId:lineNumber:columnNumber`, and events with no frame go under `UNATTRIBUTED`.
  - Outputs: `aggregatedBottomUpData` (per-frame `totalTime` = sum of event `dur`) and `topLevelFunctionCallData` (the top-level function with the largest `totalReflowTime`).
  - Thresholds: none. The insight fails if any forced reflow exists.
  - Source: [ForcedReflow.ts](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/models/trace/insights/ForcedReflow.ts)
- **INP breakdown:**
  - Input: `UserInteractions.interactionEventsWithNoNesting` (SyntheticInteractionPair events), deduplicated by `interactionId` (longest kept) and sorted by `dur`.
  - High percentile: approximated as index `min(9, floor(n/50))`. The code comment says Chrome keeps only the 10 worst events.
  - Subparts: input delay, then processing (`mainThreadHandling`), then presentation delay. These are contiguous windows starting at the event `ts`.
  - State: `informative` when the interaction is GOOD, `fail` otherwise, `pass` when there are no interactions.
  - Source: [INPBreakdown.ts](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/models/trace/insights/INPBreakdown.ts)

### Inferences
- Quicktrace can mirror DevTools' insight names, keys and states (pass/fail/informative) so its issues line up with what developers see in DevTools, Lighthouse and the MCP server (`insightName` values like `LCPBreakdown`, `DocumentLatency`).
- DevTools' forced-reflow attribution is keyed by scriptId:line:col, not URL. Quicktrace's source-mapped attribution (original file and line) could go further than DevTools' raw-frame display. DevTools itself has a `--sourceMaps` option in MCP, but how far it source-maps insight output is unverified.
- The INP p98 approximation, `min(9, floor(n/50))` over the worst interactions, can be copied directly for Quicktrace's in-page INP estimate.

### Gaps
- The algorithms for LCP breakdown, CLS culprits, render-blocking, DOM size, third parties, image delivery, duplicated JS and legacy JS weren't fetched. They live in sibling files in the same devtools-frontend directory (e.g., LCPBreakdown.ts, CLSCulprits.ts).
- The INP and forced-reflow thresholds live in handler modules that I didn't read.
- I found no primary doc in this pass that enumerates raw trace event names (RunTask, FunctionCall, Layout, UpdateLayoutTree, Paint, EventTiming, LayoutShift, LargestContentfulPaint::Candidate, animation frames). The reference doc only describes Main-track coloring, long-task red triangles for work over 50 ms, and initiator arrows (rAF to Animation Frame Fired, Install Timer to Timer Fired) — [Performance reference](https://developer.chrome.com/docs/devtools/performance/reference). Exact event names should be checked against devtools-frontend `models/trace/types/TraceEvents.ts`.

## Trace event model and forced-reflow attribution

### Takeaway
DevTools turns raw trace events into "handler" data (Renderer tree, UserInteractions, Warnings) and synthetic events (for example, SyntheticInteractionPair for INP). Insights read these handlers, not raw events directly.

### Cited Findings
- The Forced reflow insight takes its input from the Warnings handler's `FORCED_REFLOW` bucket. It uses `Renderer.entryToNode` to walk call-tree ancestors (ProfileCall and FunctionCall entries carrying `args.data` call frames) — [ForcedReflow.ts](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/models/trace/insights/ForcedReflow.ts)
- INP uses SyntheticInteractionPair events (paired EventTiming begin/end) with `inputDelay`, `mainThreadHandling` and `presentationDelay` fields — [INPBreakdown.ts](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/models/trace/insights/INPBreakdown.ts)
- Main-track rules: scripting is yellow and rendering is purple. Long tasks over 50 ms get a red triangle, with the excess shaded red. The Event log offers 1 ms and 15 ms duration filters — [Performance reference](https://developer.chrome.com/docs/devtools/performance/reference)

### Inferences
- An in-page tool like Quicktrace can't read Chrome trace events. It would have to approximate them with Long Animation Frames (LoAF) script attribution, Event Timing, LayoutShift and LCP PerformanceObserver entries. The DevTools insight logic is a reference for what to compute, but the inputs differ.

### Gaps
- How the FORCED_REFLOW warning is detected (which Layout or UpdateLayoutTree events count as "forced", based on a JS stack inside the event) was not confirmed from source in this pass.

## CPU and network throttling and lab settings

### Takeaway
Since Chrome 134, DevTools can calibrate CPU throttling to the developer's own machine and produce "low-tier mobile" and "mid-tier mobile" presets. Chrome recommends mid-tier as the typical mobile device and pairs it with CrUX-based recommendations.

### Cited Findings
- Calibration (Chrome 134+) runs a short benchmark and generates machine-specific low-tier and mid-tier mobile presets. In the blog's example, mid-tier was 3.7x on the author's machine. You can recalibrate from the dropdown or Settings — [devtools-grounded-real-world, Apr 4 2025](https://developer.chrome.com/blog/devtools-grounded-real-world)
- Chrome's guidance is to use mid-tier as "typical" mobile and low-tier for the long tail. CPU throttling does not simulate disk speed, memory bandwidth, thermal throttling or GPU-heavy work, so Chrome recommends testing on a real device — [same](https://developer.chrome.com/blog/devtools-grounded-real-world)
- The trace dropdown shows the emulation and throttling settings used for each trace — [same](https://developer.chrome.com/blog/devtools-grounded-real-world)
- Throttling is set under Capture settings (Network and CPU dropdowns, with Calibrate under CPU). DevTools "can't truly simulate mobile CPU architectures" — [Performance reference](https://developer.chrome.com/docs/devtools/performance/reference)
- Chrome 151 skips compute-pressure checks during calibration on Android devices without `PressureObserver` — [DevTools 151](https://developer.chrome.com/blog/new-in-devtools-151)
- The MCP `emulate` tool accepts `cpuThrottlingRate` (a number) and `networkConditions` (Offline / Slow 3G / Fast 3G / Slow 4G / Fast 4G). Each call replaces all emulation settings except extraHttpHeaders — [MCP tool reference](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/docs/tool-reference.md)

### Inferences
- Quicktrace should record and display the throttling and environment context alongside every captured issue, as DevTools does for each trace. Agents should be told to set CPU 4x or the calibrated mid-tier preset before measuring.

### Gaps
- The exact benchmark used for calibration and the default network preset values (latency and throughput) were not retrieved.

## DevTools extensibility API (custom tracks)

### Takeaway
Pages can add custom tracks and markers to the Performance panel with either `console.timeStamp(label, start, end, track, trackGroup, color)` (very low overhead, panel only) or `performance.measure`/`mark` with `detail.devtools` (also lands on the performance timeline). React 19.2 uses this to add Scheduler and Components tracks.

### Cited Findings
- `console.timeStamp(label, start?, end?, trackName?, trackGroup?, color?)`: start and end can be a named timestamp or ms relative to `timeOrigin`. It writes only to the Performance panel, not the performance timeline, and is designed for minimal overhead even in production — [DevTools extensibility API](https://developer.chrome.com/docs/devtools/performance/extension)
- `performance.measure` with `detail.devtools = {dataType:"track-entry", track (required), trackGroup, color, properties:[[k,v]], tooltipText}`. `performance.mark` with `{dataType:"marker", color, properties, tooltipText}`. Markers span all tracks in the Timings track — [same](https://developer.chrome.com/docs/devtools/performance/extension)
- Allowed colors: primary, primary-light, primary-dark, secondary, secondary-light, secondary-dark, tertiary, tertiary-light, tertiary-dark, error. Custom data appears only when "Capture settings > Show custom tracks" is on — [same](https://developer.chrome.com/docs/devtools/performance/extension)
- React 19.2 adds Performance Tracks:
  - Scheduler track: work by priority (blocking, transition, etc.), in 4 subtracks.
  - Components track: a flamegraph of component render and effect durations. It lists only Profiler-wrapped subtrees unless React DevTools is installed.
  - Builds: both tracks are on by default in dev. In profiling builds, only Scheduler is on by default. They are off in production.
  - Sources: [React Performance tracks](https://react.dev/reference/dev-tools/react-performance-tracks); [React 19.2 blog](https://www.react.dev/blog/2025/10/01/react-19-2)
- A Sentry pull request reportedly found significant overhead from per-render `performance.measure` entries in the Components track. This comes from a search-result snippet only and was not verified — [getsentry/sentry-javascript PR #17905](https://github.com/getsentry/sentry-javascript/pull/17905)

### Inferences
- Quicktrace can emit its own detected issues as `console.timeStamp` entries on a "Quicktrace" track, or as markers, so they appear in DevTools traces and in MCP-recorded traces with no extra integration. It can also read user-timing entries with `detail.devtools` (for example, React's measures, if exposed via `performance.getEntriesByType('measure')`) to label its own timeline.

### Gaps
- I did not confirm which other frameworks (Angular, Vue, Next.js, TanStack) ship tracks via this API as of Dec 2026.

## Lighthouse 12/13: insight audits, user flows, CI

### Takeaway
Lighthouse 13 (Oct 10 2025, Chrome 143 stable, Node 22.19+) removed the legacy performance audits. It replaced them with `*-insight` audits that share the DevTools Insights implementation. Scoring is unchanged. User flows (navigation, timespan, snapshot) remain the way to measure interactions.

### Cited Findings
- Timeline:
  - Lighthouse 12.6 (Chrome 137) added a toggle between the old audits and the Insights view.
  - Around June 2025 (12.7, Chrome 139 DevTools/PSI), Insights became the default.
  - Lighthouse 13 removed the old audits and their JSON data.
  - The stated rationale: consolidating tooling and keeping results consistent with the Performance panel's Insights.
  - Source: [Lighthouse is moving to performance insight audits](https://developer.chrome.com/blog/moving-lighthouse-to-insights)
- Old-to-new audit mapping:
  - `layout-shifts` → `cls-culprits-insight`
  - `redirects`, `server-response-time`, `uses-text-compression` → `document-latency-insight`
  - `dom-size` → `dom-size-insight`
  - `duplicated-javascript` → `duplicated-javascript-insight`
  - `font-display` → `font-display-insight`
  - `modern-image-formats`, `uses-optimized-images`, `efficient-animated-content`, `uses-responsive-images` → `image-delivery-insight`
  - `work-during-interaction` → `interaction-to-next-paint-insight`
  - `prioritize-lcp-image`, `lcp-lazy-loaded` → `lcp-discovery-insight`
  - `largest-contentful-paint-element` → `lcp-phases-insight`
  - `legacy-javascript` → `legacy-javascript-insight`
  - `uses-http2` → `modern-http-insight`
  - `critical-request-chains`, `uses-rel-preconnect` → `network-dependency-tree-insight`
  - `render-blocking-resources` → `render-blocking-insight`
  - `third-party-summary` → `third-parties-insight`
  - `uses-long-cache-ttl` → `use-cache-insight`
  - `viewport` → `viewport-insight`
  - Source: [Lighthouse 13.0](https://developer.chrome.com/blog/lighthouse-13-0)
- `non-composited-animations` and `unsized-images` remain separate diagnostic audits in Lighthouse 13 — [Lighthouse 13.0](https://developer.chrome.com/blog/lighthouse-13-0). This conflicts with the earlier plan to fold them into `cls-culprits-insight` — [moving-lighthouse-to-insights](https://developer.chrome.com/blog/moving-lighthouse-to-insights)
- Removed with no replacement (deprecated Oct 2025): first-meaningful-paint, font-size, no-document-write, offscreen-images, preload-fonts, third-party-facades, uses-passive-event-listeners, uses-rel-preload — [Lighthouse 13.0](https://developer.chrome.com/blog/lighthouse-13-0)
- User flows (Lighthouse v10+), driven by Puppeteer:
  - API: `startFlow(page)`, `flow.navigate()`, `startNavigation`/`endNavigation`, `startTimespan`/`endTimespan`, `snapshot()`, `generateReport()`, `createFlowResult()`.
  - Navigation mode gives the full performance score.
  - Timespan covers CLS, JS execution and SPA interactions, but has no score and no LCP.
  - Snapshot gives no performance metrics.
  - DevTools offers "Analyze page load", "Start timespan" and "Analyze page state".
  - Source: [Lighthouse user-flows docs](https://github.com/GoogleChrome/lighthouse/blob/main/docs/user-flows.md)
- The Chrome DevTools MCP `lighthouse_audit` tool covers accessibility, SEO, best practices and "agentic browsing", and explicitly excludes performance (use `performance_start_trace` instead). It has `mode` navigation or snapshot and `device` desktop or mobile — [MCP tool reference](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/docs/tool-reference.md)

### Inferences
- Because insight audit IDs are shared between Lighthouse JSON and DevTools, Quicktrace could ingest Lighthouse/LHCI JSON keyed on `*-insight` IDs. Results from before 13 will use legacy IDs.

### Gaps
- No source was fetched on Lighthouse CI or budgets (budget.json / LHCI assertions) in 2026, or on any Lighthouse release after 13.0. The current Lighthouse version as of Dec 2026 is unverified.

## Chrome DevTools MCP server (DevTools for agents)

### Takeaway
chrome-devtools-mcp has been stable since around Chrome 149 (Jun 2026, v1.1.1) and has grown to 63 tools in 13 categories. For performance, an agent calls `performance_start_trace` (optionally reload or autoStop), gets a summarized trace with "insight sets", then drills in with `performance_analyze_insight(insightName, insightSetId)`. Raw traces can be saved to disk, and CrUX field data is fetched by default.

### Cited Findings
- Performance tools: `performance_start_trace` (reload, autoStop, ignoreCache for a cold load, filePath to save `trace.json(.gz)`), `performance_stop_trace` (filePath), and `performance_analyze_insight` (insightName, e.g. "DocumentLatency" or "LCPBreakdown", plus insightSetId from the "Available insight sets" list). Navigate first with `navigate_page` when using reload or autoStop — [MCP tool reference](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/docs/tool-reference.md)
- Other categories:
  - Input (click, fill, fill_form, hover, press_key, type_text, drag, upload_file, handle_dialog, click_at)
  - Navigation (new_page, navigate_page, list_pages, select_page, close_page, wait_for)
  - Emulation (emulate, resize_page)
  - Network (list_network_requests, get_network_request)
  - Debugging (evaluate_script, list_console_messages with stack traces, get_console_message, take_snapshot (a11y tree with uids), take_screenshot, get_css_styles, set_logpoints, screencast_start/stop, lighthouse_audit)
  - Memory (take_heapsnapshot plus 13 analysis tools, including compare_heapsnapshots and retaining paths)
  - Opt-in: network mocks, extensions, PWA, WebAuthn, WebMCP, third-party page-defined tools
  - Source: [MCP tool reference](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/docs/tool-reference.md)
- The server summarizes very large traces into concise insight output instead of handing raw JSON to the LLM. Paul Irish's demo involved a trace of about 15M JSON lines. This is a third-party summary — [Addy Osmani, "Give your AI eyes"](https://addyosmani.com/blog/devtools-mcp/); [Chrome blog: Chrome DevTools (MCP) for your AI agent, Sep 2025](https://developer.chrome.com/blog/chrome-devtools-mcp)
- Performance tools send trace URLs to the CrUX API for field data unless disabled (`--performanceCrux=false` / `--no-performance-crux`). Usage statistics are on by default — [README](https://github.com/ChromeDevTools/chrome-devtools-mcp); [configuration.md](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/docs/configuration.md)
- Setup:
  - Generic: `{"command":"npx","args":["-y","chrome-devtools-mcp@latest"]}`.
  - Claude Code: `/plugin marketplace add ChromeDevTools/chrome-devtools-mcp`, then `/plugin install chrome-devtools-mcp@chrome-devtools-plugins`.
  - Codex: `codex plugin marketplace add ChromeDevTools/chrome-devtools-mcp`, then `codex plugin add chrome-devtools-mcp@chrome-devtools-plugins`.
  - Cursor: covered in docs/client-configurations.md (not fetched).
  - The repo ships skills, including `debug-optimize-lcp`, `memory-leak-debugging` and `a11y-debugging`.
  - Source: [README](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- Key flags:
  - Connecting to an existing browser: `--autoConnect` attaches to a running Chrome 144+ (enable it at chrome://inspect/#remote-debugging); `--browserUrl http://127.0.0.1:9222` and `--wsEndpoint` also connect to a running browser.
  - Launch: `--channel`, `--headless`, `--isolated` (temporary profile), `--viewport`.
  - Tool scope: `--slim` (3 tools), `--category*` toggles.
  - Other: `--sourceMaps` (on by default), `--redactNetworkHeaders`, `--allowedUrlPattern` (Chrome 149+), `--javascriptEvaluation=false`, `--idleTimeout`.
  - Page routing: `pageId` routing on by default.
  - Source: [configuration.md](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/docs/configuration.md)
- Chrome 149: the MCP server and CLI were declared stable (v1.1.1), with custom page-defined third-party tools, WebMCP tools and custom headers. Chrome 151 notes v1.4.0 to v1.6.0 (duplicate-strings heap tool, `experimentalGcfFormat` compact responses, pageId routing for parallel subagents, isolated contexts) — [DevTools 149](https://developer.chrome.com/blog/new-in-devtools-149); [DevTools 151](https://developer.chrome.com/blog/new-in-devtools-151)
- A tagged README for v1.13.0 exists — [v1.13.0 README](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/chrome-devtools-mcp-v1.13.0/README.md)
- Limitations:
  - Officially supports only Chrome and Chrome for Testing; requires Node LTS.
  - Exposes all browser content to the MCP client.
  - `--javascriptEvaluation=false` is "not a sandbox".
  - URL restrictions don't apply to pages already open.
  - The config file must not be agent-writable.
  - Sources: [README](https://github.com/ChromeDevTools/chrome-devtools-mcp); [configuration.md](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/docs/configuration.md)
- `--categoryExperimentalThirdParty` lets pages expose their own debugging tools to the agent, via WebMCP or "devtoolstooldiscovery" — [configuration.md](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/docs/configuration.md); [DevTools 149](https://developer.chrome.com/blog/new-in-devtools-149)

### Inferences
- Quicktrace's agent workflow could integrate in two ways:
  - (a) As a page-defined third-party/WebMCP tool, so chrome-devtools-mcp agents can call `quicktrace.getIssues()` directly.
  - (b) By emitting issues that agents fetch via `evaluate_script` or `list_console_messages`.
- Option (a) aligns with the new experimental "custom third-party tools" path.
- Quicktrace's differentiator against the MCP flow is source-mapped, in-page, continuous capture. The MCP flow is one trace at a time, summarized by insight sets.
- The latest MCP version as of Dec 2026 is at least 1.13.0, inferred from the tagged README. Exact current version unverified.

### Gaps
- The exact text format of `performance_start_trace` output (the insight-set listing, how CWV and CrUX are presented) was not captured.
- No Cursor-specific config was fetched.

## DevTools AI assistance (Gemini) for performance

### Takeaway
AI assistance can now record traces on its own, use trace events and insights as context, and render interactive widgets. Since Chrome 149 it can hand the conversation to a coding agent ("Copy to coding agent"), which is directly analogous to Quicktrace's AI-agent workflow.

### Cited Findings
- Entry points: a "Debug with AI" button next to an expanded insight, the right-click "Debug with AI" menu on trace entries, or the AI assistance panel. Open-ended questions make it record a trace with the current settings. Autonomous actions, step-by-step walkthroughs with Reveal widgets, and "Copy to coding agent" require Chrome 149+. The feature is experimental and may pause before side-effecting code — [AI assistance: performance](https://developer.chrome.com/docs/devtools/ai-assistance/performance)
- Chrome 147 (Apr 7 2026) added a context-selection agent; for performance questions it records a trace automatically — [DevTools 147 (via search summary)](https://developer.chrome.com/blog/new-in-devtools-147)
- Chrome 149 (Jun 2 2026):
  - Walkthrough widgets cover CWV and insights, LCP element, LCP breakdown and bottom-up thread activity.
  - "Copy to coding agent" offers a summarized or verbatim conversation.
  - The assistant gained Lighthouse access and runs on Gemini 3.
  - Automated styling fixes are slated for removal in Chrome 152 in favor of "Copy to coding agent".
  - Source: [DevTools 149](https://developer.chrome.com/blog/new-in-devtools-149)
- Chrome 150 added nine more widgets drawing on the Lighthouse, Network, Sources and Performance panels. Chrome 151 added Network Track and Network Requests List widgets plus GFM tables — [DevTools 150 (search summary)](https://developer.chrome.com/blog/new-in-devtools-150); [DevTools 151](https://developer.chrome.com/blog/new-in-devtools-151)
- Chrome 140 extended Gemini debugging to more insights — [DevTools 140 "Debug more insights with Gemini"](https://developer.chrome.com/blog/new-in-devtools-140)

### Inferences
- Chrome's own direction is "diagnose in the browser, then hand a summarized prompt to the coding agent". Quicktrace's issue → agent-prompt export follows the same pattern and could match its format (summary plus verbatim context).

### Gaps
- What trace data is sent to Gemini, and the privacy, region, age and enterprise-policy requirements, were not on the fetched page.
- No Chrome 152 or later "What's new" post (Sep–Dec 2026) was found in this search, so features from the last ~4 months may be missing.
