# Agentic performance tooling and automation for web apps (as of Dec 2026)

Scope note: this covers how AI coding agents get performance data and tools today, and which automation pieces (tracing, budgets, CI) Quicktrace could expose. Research was capped at about 20 tool calls, so Datadog, Vercel, and Cursor/Copilot-specific perf integrations were checked only lightly (see Gaps).

## 1. MCP servers and agent-facing tools for performance

### Takeaway
Chrome DevTools MCP is the reference agent perf tool. It exposes trace start/stop, a named-insight drill-down, CPU/network emulation, memory snapshots, and Lighthouse. Its most important 2026 addition for Quicktrace is the experimental "third-party developer tools" API, which lets an in-page library register its own tools that agents call through DevTools MCP. React already uses this API (react-devtools-cdt-mcp), and Quicktrace could too, alongside or instead of its own standalone MCP server.

### Cited Findings
**Chrome DevTools MCP (ChromeDevTools/chrome-devtools-mcp)**
- Announced by Chrome as a public preview that "adds debugging capabilities to your AI agent". Example prompts ask the agent to record a trace and investigate high LCP — [Chrome blog](https://developer.chrome.com/blog/chrome-devtools-mcp)
- The tool reference lists 63 tools in 13 categories, many behind opt-in flags — [tool-reference.md](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- Performance tools:
  - `performance_start_trace` takes `reload`, `autoStop`, `ignoreCache` (cold load) and `filePath` (saves the raw `trace.json(.gz)`).
  - `performance_stop_trace` takes `filePath`.
  - `performance_analyze_insight(insightSetId, insightName)` takes insight names such as `DocumentLatency` and `LCPBreakdown`, using only IDs from the "Available insight sets" list that the trace result returns.
  - Source: [tool-reference.md](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- Emulation: `emulate` takes `cpuThrottlingRate`, `networkConditions` (Slow 3G through Fast 4G), viewport, userAgent, and more. Each call replaces all previous settings — [tool-reference.md](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- `lighthouse_audit` (navigation or snapshot mode) covers a11y, SEO, best practices and "agentic browsing" but explicitly excludes performance. The docs point to `performance_start_trace` for that — [tool-reference.md](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- Memory tooling (behind `--memoryDebugging=true`) has 14 heap snapshot tools, including `compare_heapsnapshots` and detached-DOM filters — [tool-reference.md](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- Other relevant tools:
  - `list_network_requests` and `get_network_request`
  - `list_console_messages`, with stack traces
  - `set_logpoints` (`url:line:col expression`)
  - `screencast_start`
  - `evaluate_script`
  - `take_snapshot`, an a11y tree with element uids
  - Source: [tool-reference.md](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- The server ships agent skills:
  - `chrome-devtools` and `chrome-devtools-cli`
  - `debug-optimize-lcp` and `memory-leak-debugging`
  - `a11y-debugging`, `cookie-debugging` and `troubleshooting`
  - They install as plugins for Claude Code, Codex, Copilot/VS Code and Gemini CLI. The README warns to update skills together with the server because "outdated skills can reference changed tools" — [README](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- Flags include `--slim` (reduced tool set), `--headless`, `--isolated`, `--no-performance-crux` and `--no-usage-statistics` — [README](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- Adoption: about 60.1k GitHub stars at time of fetch (Dec 2026) — [README](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- Addy Osmani's secondary account: start/stop trace records the page, and `performance_analyze_insight` "can automatically extract performance metrics and insights" such as LCP and TBT from the trace — [addyosmani.com](https://addyosmani.com/blog/devtools-mcp/)

**Third-party developer tools API (key for Quicktrace)**
- Published June 18, 2026. Lets "frameworks, libraries, and apps expose their internal runtime state" to agents through DevTools MCP — [Chrome blog](https://developer.chrome.com/blog/devtools-for-agents-3p-tools)
- How it works:
  - DevTools MCP dispatches a `devtoolstooldiscovery` event on `window` on each navigation or page selection.
  - The page calls `event.respondWith()` with a ToolGroup (name, description, and tools with `inputSchema` in JSON Schema plus an `execute` function that runs in page context and returns serializable data).
  - Returned DOM elements map to the same UIDs as `take_snapshot`.
  - Source: [Chrome blog](https://developer.chrome.com/blog/devtools-for-agents-3p-tools)
- Agents use `list_3p_developer_tools` and `execute_3p_developer_tool`, which validates input against the schema. They can also call these tools inside `evaluate_script` to chain steps — [Chrome blog](https://developer.chrome.com/blog/devtools-for-agents-3p-tools)
- Status: experimental. Needs DevTools MCP 0.25.0+ and `--categoryExperimentalThirdParty`. Angular has shipped Signal Graph and DI Graph tools, and React is experimenting. The post describes no security model beyond schema validation — [Chrome blog](https://developer.chrome.com/blog/devtools-for-agents-3p-tools)

**React DevTools for agents (react-devtools-cdt-mcp)**
- An experimental in-page library (pinned at 0.0.1 on the docs page), not an MCP server. You import `react-devtools-cdt-mcp/register` before react-dom, and Chrome DevTools MCP discovers the tools automatically — [react.dev](https://react.dev/reference/dev-tools/react-devtools-cdt-mcp)
- Tools:
  - `react_get_component_tree` and `react_find_components`
  - `react_get_component_by_uid` (props and hooks) and `react_get_component_by_dom_element`
  - `react_get_owner_stack` and `react_get_component_source`
  - `react_start_profiling` and `react_stop_profiling`
  - `react_get_trace_overview` (every commit) and `react_get_commit_report` (which components rendered and how long each took)
  - Source: [react.dev](https://react.dev/reference/dev-tools/react-devtools-cdt-mcp)
- Component uids like `"r5"` stay stable across re-renders but not across reloads. Source locations need dev builds, and the library itself slows the app (dev only) — [react.dev](https://react.dev/reference/dev-tools/react-devtools-cdt-mcp)

**React Scan / React Grab / React Doctor (Aiden Bai)**
- The React Scan README shows no MCP, JSON or agent endpoint. It exposes `onRender(fiber, renders)`, `onCommitStart` and `onCommitFinish`. It points coding agents to "React Doctor", described as bringing "React Scan's performance focus to coding agents". The repo has about 21.9k stars and contains an `AGENTS.md` — [react-scan README](https://github.com/aidenybai/react-scan)
- React Grab sends selected element context (component and source) from the browser to a local server exposed over MCP (`npx grab@latest add mcp`). It claims tasks are "up to 3× faster", a vendor figure that is unverified — [React Grab docs](https://www.mintlify.com/aidenybai/react-grab/integrations/mcp)

**Playwright MCP (microsoft/playwright-mcp)**
- Defaults to accessibility snapshots (`browser_snapshot`) rather than screenshots. It has no dedicated performance tool. Tracing (`browser_start_tracing` / `browser_stop_tracing`), video and recording sit under `--caps=devtools`, and network mocking under `--caps=network` — [playwright-mcp README](https://github.com/microsoft/playwright-mcp)
- The README now suggests coding agents may do better with the Playwright CLI plus SKILLS because CLI commands cost fewer tokens than MCP tool schemas and a11y trees. It keeps MCP for exploratory, long-running and stateful workflows — [playwright-mcp README](https://github.com/microsoft/playwright-mcp)

**Production/RUM MCP servers**
- Sentry MCP:
  - Lets assistants "analyze distributed traces and performance data to pinpoint slowdowns", with `search_traces` and `search_logs` (natural language, needing an LLM provider).
  - Tools are grouped into skills (inspect, seer, triage, project-management). Seer, Sentry's root-cause agent, can be called to generate root causes and fixes.
  - Source: [getsentry/sentry-mcp](https://github.com/getsentry/sentry-mcp); [Sentry blog](https://blog.sentry.io/yes-sentry-has-an-mcp-server-and-its-pretty-good)
- Vercel's `vercel-optimize` agent skill audits a deployed project for cost, performance, reliability and caching. It "collects Vercel metrics first, then investigates only the routes and files those metrics point to" — [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)

### Inferences
- Exposing Quicktrace's issues through Chrome DevTools' `devtoolstooldiscovery` would put them in front of any agent already using DevTools MCP (the most popular browser MCP) without a separate server. Example tools: `quicktrace_list_issues`, `quicktrace_get_issue`, `quicktrace_start_capture` and `quicktrace_stop_capture`. A standalone MCP server is still useful for agents not using DevTools MCP.
- Tool design converges on a two-level pattern: a compact list or summary with IDs, then drill-down by ID (insight sets and `analyze_insight`, react trace overview and commit report). Quicktrace's MCP should mirror this.
- Pairing field data (Sentry, Vercel, CrUX) with lab data is an emerging pattern. DevTools MCP already pulls CrUX by default.

### Gaps
- I did not verify the exact text and format of `performance_start_trace` output (the insight-set listing) or its token size.
- Datadog MCP, Vercel MCP (as opposed to the skill), and Cursor/Copilot-specific perf integrations were not researched. I found no dedicated commercial "performance agent" product beyond Sentry Seer and Vercel's skill.
- I could not confirm the exact public-preview date of DevTools MCP (2025) from fetched pages.

## 2. How agents verify a performance fix

### Takeaway
None of the agent tools found build in a statistically rigorous before/after loop. The DevTools MCP flow is: trace, insight, edit, re-trace, and it is anecdotal. Rigor comes from classic tooling (Lighthouse medians over 5 runs, tachometer's auto-sampled 95% confidence intervals). This is a clear opening for Quicktrace to offer a `compare`/`verify` tool that returns a verdict with confidence intervals.

### Cited Findings
- Lighthouse variability:
  - "The median Lighthouse score of 5 runs is twice as stable as 1 run."
  - Use the median, p90 or min/max. With lhci, use `-n 5` and pick the `isRepresentativeRun`. In Node, use `computeMedianRun`.
  - Simulated throttling mitigates network variability best, and no throttling setting fixes page nondeterminism.
  - Don't run concurrent Lighthouse runs on one machine. Minimum hardware is 2 dedicated cores and 2GB RAM.
  - Source: [Lighthouse variability.md](https://github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md)
- Tachometer:
  - Takes at least 50 samples per benchmark by default, run round-robin.
  - Auto-samples until the difference is resolved against conditions like `0%`, `10%` or `0.5ms`, or until a 3-minute timeout.
  - Reports 95% confidence intervals on percent change, with each pair labeled faster, slower or ambiguous.
  - If the true difference is near the threshold, sampling may not resolve before the timeout.
  - Source: [google/tachometer](https://github.com/google/tachometer)
- DevTools MCP gives the measurement primitives for re-measurement:
  - `performance_start_trace` with `reload` and `ignoreCache` (repeatable cold loads)
  - `emulate` with `cpuThrottlingRate` and network presets
  - Raw trace export via `filePath`
  - `compare_heapsnapshots` for memory fixes
  - Source: [tool-reference.md](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- React's agent tools support interaction-level re-verification: start profiling, perform the interaction, stop, then read commit reports with per-component durations — [react.dev](https://react.dev/reference/dev-tools/react-devtools-cdt-mcp)
- Paul Irish's Dec 2025 talk (as written up) covers trace summarization but not a fix-verify loop — [WorkOS](https://workos.com/blog/chrome-devtools-bringing-browser-state-to-your-coding-agent)
- Dallacqua's core principle for agent perf work is "Trust but verify", with human verification still needed (Dec 31, 2025) — [PerfPlanet](https://calendar.perfplanet.com/2025/teaching-agents-about-performance-insights/)

### Inferences
- A Quicktrace "verify" tool could:
  - re-run the same interaction N times (round-robin baseline and candidate where possible)
  - report median, p75 and a confidence interval for the delta
  - return `improved`, `regressed` or `inconclusive`
- A verdict like that stops agents from declaring victory on a single noisy run. Throttling settings and the run count belong in the output so the agent can report them.
- Behavior preservation should be part of verification too: same rendered output, no new console errors (DevTools MCP `list_console_messages`, snapshot diff).

### Gaps
- I found no published data on how often agent "perf fixes" actually improve metrics once statistically checked.
- Lighthouse user-flow and Puppeteer `page.tracing` agent recipes were not fetched in this pass.

## 3. CI performance budgets and how results reach PRs and agents

### Takeaway
Mature budget tools (Lighthouse CI and size-limit) already gate PRs through status checks and PR comments. Their outputs are designed for humans, but they are deterministic pass/fail signals an agent can loop on. Lighthouse CI's aggregation options and size-limit's `--why` are the most agent-useful parts.

### Cited Findings
- Lighthouse CI assertions:
  - Presets are `lighthouse:all`, `lighthouse:recommended` (warns on metrics below 90) and `lighthouse:no-pwa`.
  - Each assertion's level is `off`, `warn` or `error`, with `minScore`, `maxNumericValue` and `maxLength`.
  - `aggregationMethod` is one of `median`, `optimistic` (the default), `pessimistic` or `median-run`.
  - `assertMatrix` applies assertions per URL pattern. Budgets can be inline as `resource-summary:<type>:(size|count)` or come from budget.json.
  - Source: [LHCI configuration](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md)
- Lighthouse CI collection and reporting:
  - `numberOfRuns` defaults to 3.
  - Upload targets are `temporary-public-storage` (public link, deleted after a few days), a self-hosted `lhci` server, or `filesystem` (`manifest.json`, no GitHub checks).
  - GitHub status checks work via token or the LHCI GitHub App. `githubStatusContextSuffix` separates mobile and desktop.
  - Source: [LHCI configuration](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md)
- Size Limit:
  - Measures Brotli/Gzip size including dependencies, and optionally time via headless Chrome (the time numbers are "unstable").
  - Limits look like `"10 kB"` or `"500 ms"`.
  - The `andresz1/size-limit-action` posts size diffs as PR comments and can fail PRs. `--why` explains bundle composition via Statoscope.
  - Source: [ai/size-limit](https://github.com/ai/size-limit)

### Inferences
- The `filesystem` target plus `manifest.json` (LHCI) and size-limit's JSON output are machine-readable inputs an agent can read. Quicktrace could emit a similar `quicktrace-report.json`, with issues, metrics and run metadata, for CI and agents to diff.
- "Optimistic" as the default aggregation means LHCI tolerates noise by design. Agents should be told which aggregation was used before treating a pass as proof of a fix.

### Gaps
- I did not research web-vitals-in-Playwright CI recipes, bundle analyzers beyond size-limit, or agent-native CI integrations (for example agents reading check runs) in detail.

## 4. Presenting performance findings to LLMs

### Takeaway
Raw traces are far too large for an agent's context (about 15M lines of JSON in Paul Irish's example). The accepted approach is to pre-parse traces with DevTools' trace engine into named insights, give a short summary with IDs, and let the agent drill down on demand. Practitioners report quality degrading before the context window is half full, so narrow, problem-scoped context beats completeness.

### Cited Findings
- Paul Irish (Chrome DevTools) at MCP Night, written up Dec 12, 2025:
  - The example trace was about 15 million lines, and "You can't just dump 15 million lines into a context window."
  - The MCP server parses the trace, identifies patterns, and distills a concise summary of insights that encodes the Chrome team's perf expertise.
  - He also mentioned discussions of a performance spec to standardize how perf data is exposed.
  - Source: [WorkOS](https://workos.com/blog/chrome-devtools-bringing-browser-state-to-your-coding-agent)
- Vinicius Dallacqua, Dec 31, 2025:
  - Used the DevTools trace engine to produce structured, categorized output (insights, interactions, network events).
  - Warns that nested events and time-range relationships (such as INP presentation-delay attribution) can't be read in isolation.
  - Reports quality degradation "before the window is half full".
  - Splits trace data into problem-specific segments and uses a small LLM router to pick specialized workflows instead of embedding-based RAG.
  - Free-form tool calling was unreliable, so fixed workflows worked better, with only task-relevant tools active.
  - LLMs "guess at hidden meanings in event attributes" and are confidently wrong.
  - Source: [PerfPlanet](https://calendar.perfplanet.com/2025/teaching-agents-about-performance-insights/)
- DevTools' own AI assistance:
  - For performance, it sends the selected call frame. Ask AI can request more trace data (load timings, network requests, styling).
  - Performance > Insights has a "Debug with AI" entry point (DevTools 140).
  - Source: [DevTools data usage](https://developer.chrome.com/docs/devtools/ai-assistance/data-usage-and-enterprise-controls); [New in DevTools 140](https://developer.chrome.com/blog/new-in-devtools-140)
- Token cost of tools themselves:
  - Playwright recommends its CLI over MCP for coding agents because MCP tool schemas and a11y trees use more tokens — [playwright-mcp README](https://github.com/microsoft/playwright-mcp)
  - DevTools MCP offers `--slim` for a reduced tool set — [README](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- Source mapping:
  - React's agent tools return source locations and owner stacks, in dev builds only — [react.dev](https://react.dev/reference/dev-tools/react-devtools-cdt-mcp)
  - The 3p tools API maps returned DOM elements to snapshot UIDs so agents can act on them — [Chrome blog](https://developer.chrome.com/blog/devtools-for-agents-3p-tools)

### Inferences
- Quicktrace's existing output (structured, source-mapped issues) matches this best practice. To strengthen it:
  1. Keep a compact index (issue id, type, severity, metric impact in ms, `file:line`) under a fixed token budget.
  2. Provide per-issue drill-down that includes causal context such as the INP phase breakdown and the initiator chain.
  3. State explicitly what each field means, to avoid the "hidden meaning" guessing failure.
  4. Include repro steps (URL, interaction, throttling) and measurement conditions.
  5. Keep the tool count small.

### Gaps
- I found no published, quantified token budgets for DevTools MCP insight output, and no controlled study comparing JSON and prose formats for perf findings.

## 5. Prompt/skill design and documented failure modes

### Takeaway
A crowded field of community "web-perf" skills exists, plus first-party ones (Chrome's `debug-optimize-lcp`, Vercel's `react-best-practices`). The successful pattern is: measure first, prioritize by impact (waterfalls and bundle before re-renders and micro-optimizations), and scope narrowly. Over-memoization is a widely discussed anti-pattern, but I found no rigorous documentation of it as an agent-specific failure.

### Cited Findings
- Vercel `react-best-practices`:
  - "40+ rules across 8 categories, prioritized by impact", though only 7 categories are listed.
  - Order: eliminating waterfalls (Critical), then bundle size (Critical), server-side (High), client data fetching (Medium-High), re-render optimization (Medium), rendering (Medium), JS micro-optimizations (Low-Medium).
  - Source: [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)
- Vercel `vercel-optimize` gathers metrics first, then investigates only the routes and files the metrics point to (measure-first scoping) — [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)
- Chrome DevTools MCP ships `debug-optimize-lcp` and `memory-leak-debugging` skills — [README](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- Community skills include:
  - addyosmani `web-quality-skills` (Lighthouse/CWV)
  - secondsky `web-performance-audit`
  - mksglu `web-perf`, which runs audits via DevTools MCP
  - tech-leads-club `core-web-vitals`
  - These are listed on aggregator directories with unverified metadata — [claudeskills.info (addyosmani)](https://claudeskills.info/skills/addyosmani/web-quality-skills/performance/); [skills.sh mksglu/web-perf](https://skills.sh/mksglu/skills/web-perf); [tessl web-performance-audit](https://tessl.io/registry/skills/github/secondsky/claude-skills/web-performance-audit)
- Agent workflow failure modes:
  - Broad objectives lead to confusion and hallucinations.
  - Free-form tool calling is unreliable.
  - Too many active tools waste context.
  - LLMs misread event attributes.
  - Source: [PerfPlanet](https://calendar.perfplanet.com/2025/teaching-agents-about-performance-insights/)
- Memoization guidance:
  - React treats useMemo strictly as an optimization ("if your code doesn't work without it, find the underlying problem") — [react.dev useMemo](https://zh-hant.react.dev/reference/react/useMemo)
  - Memoizing "everything just to be safe" can make apps slower — [Steve Kinney](https://stevekinney.com/courses/react-performance/avoiding-over-memoization)
  - useCallback is often useless when dependencies change on every render — [TkDodo](https://tkdodo.eu/the-useless-use-callback)
  - React Compiler reduces routine memoization but doesn't remove real bottlenecks — [Syncfusion](https://www.syncfusion.com/blogs/post/react-compiler-usememo-usecallback.md)
  - A DEV post on "vibe coding useCallback" frames reflexive memoization as an AI-era trap (opinion piece) — [DEV](https://dev.to/samabaasi/how-react-works-part-7-the-trap-of-vibe-coding-usecallback-25cg)

### Inferences
- A Quicktrace skill or prompt should:
  1. require a baseline measurement and verification before and after
  2. rank fixes by measured impact, with the categories ordered as Vercel orders them
  3. forbid adding `memo`/`useMemo`/`useCallback` unless a commit report shows the wasted render and its duration
  4. tell the agent to preserve behavior (tests, console errors, rendered output)
  5. scope each session to one issue
- Quicktrace's copy-to-AI prompt could embed these guardrails directly.

### Gaps
- I found no benchmark or study measuring agent success rates on perf fixes, and no first-party Anthropic, OpenAI or Cursor doc specifically about web-perf prompting.

## 6. Security and privacy when exposing page data to agents

### Takeaway
Every major tool disclaims being a security boundary and warns that page content, including PII, goes to the model. Defaults also send data to third parties: CrUX lookups and usage stats in DevTools MCP, and Google AI services in DevTools AI assistance. Quicktrace should redact by default and run fully locally.

### Cited Findings
- Chrome DevTools MCP:
  - Exposes browser content to MCP clients, which "can inspect or modify data". Avoid sharing sensitive or personal information.
  - Collects usage statistics by default (opt out with `--no-usage-statistics`; they are disabled when `CI` is set).
  - Performance tools may send trace URLs to the CrUX API (`--no-performance-crux`).
  - Checks npm for updates by default.
  - Source: [README](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- Playwright MCP:
  - "is not a security boundary". `browser_run_code_unsafe` is "RCE-equivalent", and `--allowed-origins` is not a security boundary.
  - `--secrets` and `--redact-url-params` scrub values from responses but are "conveniences, not security features".
  - File access is limited to workspace roots by default. `--allowed-hosts` provides DNS-rebinding protection.
  - Source: [playwright-mcp README](https://github.com/microsoft/playwright-mcp)
- The 3p developer tools API describes no access control or data-handling model beyond input schema validation — [Chrome blog](https://developer.chrome.com/blog/devtools-for-agents-3p-tools)
- DevTools AI assistance:
  - Sends prompts and trace-derived data to Google. Human reviewers may read inputs and outputs.
  - Training defaults vary by account type.
  - Admins can disable it via the `DevToolsGenAiSettings` policy (value 2).
  - Source: [DevTools data usage](https://developer.chrome.com/docs/devtools/ai-assistance/data-usage-and-enterprise-controls)
- LHCI `temporary-public-storage` makes reports public to anyone with the link, so URLs and page content leak — [LHCI configuration](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md)
- React agent tools expose props and hooks state, which can contain user data — [react.dev](https://react.dev/reference/dev-tools/react-devtools-cdt-mcp)

### Inferences
- Quicktrace's agent output should:
  - redact query strings and fragments, token-like strings and emails by default
  - give element selectors and source locations rather than text content
  - include no props or state values unless the user opts in
  - be dev-only (as with react-devtools-cdt-mcp) and bind any local MCP or WebSocket endpoint to localhost with an origin check
- Clearly stating "no data leaves the machine" would set Quicktrace apart from DevTools MCP's CrUX and telemetry defaults.

### Gaps
- I found no documented incidents of PII leakage through perf MCP tools, and no guidance from MCP spec docs specific to perf data. The MCP security best-practices page was not fetched.
