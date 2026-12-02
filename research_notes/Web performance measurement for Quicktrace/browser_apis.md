# Browser performance measurement APIs for in-page JS (state as of Dec 2026)

Scope note: research done 2026-12-01 with a budget of about 20 tool calls. Items marked UNVERIFIED in Gaps come from background knowledge and were not confirmed against a source in this pass.

## Event Timing / INP

### Takeaway
Event Timing is now cross-engine. Safari 26.2 (Dec 12, 2025) shipped it, which made LCP and INP "Baseline Newly available". Chrome still measures interaction end to `presentationTime`, while Firefox and Safari measure to the earlier `paintTime`, so cross-browser INP values are not like-for-like. The spec now has a `targetSelector` attribute, which Quicktrace should prefer over keeping a live `target` reference.

### Cited Findings
- `PerformanceEventTiming` attributes: `processingStart`, `processingEnd`, `cancelable`, `target`, `targetSelector`, `interactionId`. — [Event Timing spec](https://w3c.github.io/event-timing/)
- Entries are buffered at a 104 ms default threshold. A `PerformanceObserver` `durationThreshold` is clamped to max(16, requested), so the minimum is 16 ms. — [Event Timing spec](https://w3c.github.io/event-timing/); [web.dev INP](https://web.dev/articles/inp)
- `duration` runs from the event's `startTime` to the next rendering update and is rounded to 8 ms granularity. — [Event Timing spec](https://w3c.github.io/event-timing/)
- Exposed events: trusted pointer, mouse, touch, keyboard, input, composition, click, and drag/drop events. Continuous events (`pointermove`, `touchmove`, `wheel`, `drag`) are excluded. — [Event Timing spec](https://w3c.github.io/event-timing/)
- `interactionId` rules:
  - It is 0 unless the event is part of a tap/drag (`pointerdown`/`pointerup`/`click`) or a key press (`keydown`/`keyup`).
  - A `pointerdown` that ends in a scroll is excluded, and `pointercancel` leaves the ID at 0.
  - `keyup` is paired with the earlier `keydown`, and keyCode 229 (IME) is special-cased.
  - During IME composition: `keyup` with `isComposing` gets 0, `compositionstart` gets 0 and flushes pending keydowns, and `input` events count only while `isComposing` is true.
  — [Event Timing spec](https://w3c.github.io/event-timing/)
- The first entry with a non-zero `interactionId` is emitted as `first-input`, whatever the threshold. — [Event Timing spec](https://w3c.github.io/event-timing/)
- `performance.interactionCount` counts distinct interactions. The internal interaction ID counter starts at a random value between 100 and 10000, so `interactionId` values are not counters. `performance.eventCounts` maps each event type to its dispatch count. — [Event Timing spec](https://w3c.github.io/event-timing/)
- INP counts only clicks, taps and key presses. Hover, zoom and scroll are not observed. An interaction is the group of events for one gesture, and the longest event sets its latency. — [web.dev INP](https://web.dev/articles/inp)
- INP selection: report the worst interaction, but ignore "one highest interaction for every 50 interactions" (roughly p98). Keep a worst-N list (10 is common) to approximate it. Report on `visibilitychange` to hidden, and reset to 0 on bfcache restore. — [web.dev INP](https://web.dev/articles/inp)
- Thresholds: Good is 200 ms or less, Poor is above 500 ms, both at p75. If there were no interactions, INP is undefined. — [web.dev INP](https://web.dev/articles/inp)
- Interactions inside iframes count toward the metric but are not reported to the parent by the API. Sub-frames must forward their entries. — [web.dev INP](https://web.dev/articles/inp)
- Latency breakdown: input delay (until the first handler starts), processing duration (handlers running), presentation delay (handlers done until the frame is shown). — [web.dev INP](https://web.dev/articles/inp)
- Safari 26.2 shipped LCP and Event Timing on Dec 12, 2025. All major engines now support both. — [web.dev blog, Dec 17 2025](https://web.dev/blog/lcp-and-inp-are-now-baseline-newly-available)
- Chrome measures to `presentationTime`, and Firefox and Safari measure to `paintTime`. The difference is a few milliseconds and applies to both LCP and INP. — [web.dev blog](https://web.dev/blog/lcp-and-inp-are-now-baseline-newly-available)
- DebugBear reports bugs in Safari's INP that sometimes produce unreasonably high values. — [DebugBear](https://debugbear.com/blog/firefox-safari-web-vitals) (via search snippet; full page not fetched)
- CrUX still collects data only from eligible Chrome users. — [web.dev blog](https://web.dev/blog/lcp-and-inp-are-now-baseline-newly-available)

### Inferences
- Quicktrace should observe `event` with `durationThreshold: 16` plus `first-input`. Group by `interactionId` and take the max duration. Skip entries with `interactionId === 0`, but keep them for showing input delay on non-interaction events if useful.
- Reading `targetSelector`, where it exists, avoids keeping detached DOM nodes alive and works even after the node is removed.
- Label the browser next to INP values. Safari and Firefox values end at `paintTime` and are not directly comparable with Chrome.
- Because of the 8 ms rounding, use `processingStart`/`processingEnd` and LoAF timestamps for sub-8 ms precision. Do not compute the breakdown from `duration` alone.

### Gaps
- I did not confirm whether `targetSelector` has shipped in any browser, or in which versions.
- The buffer size for `buffered: true` on `event` entries is not in the spec text I read. It is believed to be 150 (UNVERIFIED).
- The exact Firefox version that first shipped `interactionId`/INP support was not confirmed.

## Long Animation Frames (LoAF)

### Takeaway
LoAF has been in Chrome since version 123. As of the April 2026 W3C Working Draft, the spec has grown new fields: `styleDuration`, `layoutDuration`, per-script `forcedStyleDuration`/`forcedLayoutDuration`, `sourceLine`/`sourceColumn`, `windowAttribution`, `executionStart`, and `paintTime`/`presentationTime` via PaintTimingMixin. Firefox and Safari still do not support LoAF.

### Cited Findings
- Frame entry (`entryType: "long-animation-frame"`):
  - `startTime`; `duration` (start to `paintTime` if there was a paint, otherwise to the frame's end).
  - `renderStart` (0 if no rendering update); `styleAndLayoutStart`.
  - `styleDuration` and `layoutDuration`: render-phase only, 0 when there was no rendering. They cannot exceed the window from `styleAndLayoutStart` to the end.
  - `firstUIEventTimestamp` (coarsened, 0 if none); `scripts` (frozen array).
  - Includes PaintTimingMixin.
  — [LoAF spec](https://w3c.github.io/long-animation-frames/)
- `blockingDuration` algorithm: sort task durations in descending order. If there was rendering, add the render duration to the longest task (or append it if there were no tasks). Sum each duration's amount over 50 ms. — [LoAF spec](https://w3c.github.io/long-animation-frames/)
- Script entry (`entryType: "script"`):
  - `invokerType`: `classic-script`, `module-script`, `event-listener`, `user-callback`, `resolve-promise`, or `reject-promise`.
  - `invoker` depends on the type: the script URL, `TARGET#id.onclick`-style for listeners, the callback name for user callbacks, or `name.then`/`name.catch` for promises.
  - Timing: `startTime`, `duration`, `executionStart`, `pauseDuration`.
  - Source: `sourceURL`, `sourceFunctionName`, `sourceCharPosition`, `sourceLine`, `sourceColumn`.
  - Forced work: `forcedStyleDuration`, `forcedLayoutDuration`, `forcedStyleAndLayoutDuration` (their sum).
  - Context: `window`, `windowAttribution` (`self`, `descendant`, `ancestor`, `same-page`, `other`).
  — [LoAF spec](https://w3c.github.io/long-animation-frames/)
- Thresholds: a frame must exceed 50 ms, and a script must exceed 5 ms to be listed. Frames of 50 ms or more with no visible update are still reported. — [LoAF spec](https://w3c.github.io/long-animation-frames/)
- Cross-origin (muted-error) scripts:
  - `sourceURL` shows the pre-redirect URL, and `executionStart` equals `startTime` (compile time is hidden).
  - Callbacks and promises they define omit function name, char position, line and column.
  - Only http, https and blob URLs are serialized; `data:` URLs become "data:".
  - Timestamps are coarsened, and entries go only to participating local roots.
  — [LoAF spec](https://w3c.github.io/long-animation-frames/)
- Style/layout split:
  - The Intent to Experiment proposed `styleDuration`, `forcedStyleDuration`, `layoutDuration` and `forcedLayoutDuration`.
  - It ran as the origin trial "Long Animation Frames - separate style and layout durations" (Finch feature `LongAnimationFrameStyleDuration`), and an Intent to Ship followed.
  - WPT has tests for `styleDuration` and `layoutDuration`.
  — [Intent to Experiment](https://groups.google.com/a/chromium.org/g/blink-dev/c/qvGqBcSOFTQ); [Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/jWDYVP9tbgU/m/B_dfyOoqAAAJ); [Edge OT](https://developer.microsoft.com/en-us/microsoft-edge/origin-trials/trials/349e23d8-799a-4ac2-b45a-ffb91e09b4ce)
- LoAF shipped in Chrome 123 after an origin trial. — [Chrome LoAF docs](https://developer.chrome.com/docs/web-platform/long-animation-frames)
- Spec status: W3C Working Draft dated 2026-04-28. — [W3C TR](https://www.w3.org/TR/2026/WD-long-animation-frames-20260428/)
- Firefox: web-features and caniuse list it as unsupported (caniuse through Firefox 155). Mozilla bug 1348405 is still open. A Firefox 155 bug "Support Long Animation Frames in Web Workers" is a WPT sync, not proof of shipping. — [web-features](https://web-platform-dx.github.io/web-features-explorer/features/long-animation-frames); [caniuse](https://caniuse.com/wf-long-animation-frames); [bug 2055972](https://bugzilla.mozilla.org/show_bug.cgi?id=2055972)
- Pairing with INP (web-vitals implementation):
  - `longAnimationFrameEntries` holds the LoAFs that overlap the interaction.
  - `longestScript` has `{entry, subpart: input-delay | processing-duration | presentation-delay, intersectingDuration}`.
  - Totals: `totalScriptDuration` (scripts over 5 ms, excluding forced style/layout), `totalStyleAndLayoutDuration` (includes forced), `totalPaintDuration` (off-main-thread time after the last LoAF), and `totalUnattributedDuration` (undefined if there are no LoAFs).
  — [web-vitals README](https://github.com/GoogleChrome/web-vitals)

### Inferences
- Quicktrace should feature-detect and display `styleDuration`/`layoutDuration`, the forced-style/forced-layout split, `sourceLine`/`sourceColumn`, and `windowAttribution`. Each one adds precision beyond `forcedStyleAndLayoutDuration` and `sourceCharPosition`.
- To pair LoAF with an interaction, select LoAFs where `loaf.startTime < interaction.startTime + duration` and `loaf.startTime + loaf.duration > interaction.startTime`. Then clip each script's intersection to the input-delay, processing or presentation subpart, as web-vitals does.
- Time from scripts under 5 ms, and from cross-origin scripts, shows up as unattributed. The overlay should present it as "unattributed", not hide it.
- If `windowAttribution` shows that LoAF time came from iframes, display that origin.

### Gaps
- I did not confirm which Chrome stable milestone shipped `styleDuration`/`layoutDuration` and `sourceLine`/`sourceColumn`. The blink-dev threads' dates were inconsistent.
- The LoAF buffer limit for `buffered: true` was not found (it is in the unread part of the spec).
- No WebKit standards position on LoAF was found.

## Layout Instability (CLS), LCP, Element Timing, Container Timing

### Takeaway
CLS is still Chromium-only. LCP is in all three engines. LCP subparts come from LCP, Navigation Timing and Resource Timing together. Container Timing, an `elementtiming` for whole subtrees, is in a Chrome origin trial (M148–153).

### Cited Findings
- CLS session window: shifts less than 1 s apart, with a maximum window length of 5 s. CLS is the largest window's sum. — [web.dev CLS](https://web.dev/articles/cls)
- `hadRecentInput`: true for shifts within 500 ms of a discrete input (tap, click, keypress). Scroll, drag and pinch do not count. Exclude those shifts from CLS. — [web.dev CLS](https://web.dev/articles/cls)
- Shift score = impact fraction × distance fraction. The distance is divided by the viewport's larger dimension. Thresholds are Good ≤ 0.1 and Poor > 0.25, and the value resets on bfcache restore. — [web.dev CLS](https://web.dev/articles/cls)
- CLS "is not supported beyond Chromium-based browsers". — [web.dev blog](https://web.dev/blog/lcp-and-inp-are-now-baseline-newly-available); web-vitals lists `onCLS()` as Chromium-only — [web-vitals](https://github.com/GoogleChrome/web-vitals)
- LCP subparts, which sum exactly to LCP:
  - TTFB.
  - Resource load delay: TTFB to the start of the resource request; 0 for text.
  - Resource load duration.
  - Element render delay: resource loaded to rendered.
  Guideline split: ~40% TTFB, <10% load delay, ~40% load duration, <10% render delay. Data comes from the LCP, Navigation Timing and Resource Timing APIs. — [web.dev optimize LCP](https://web.dev/articles/optimize-lcp)
- web-vitals LCP attribution fields: `target`, `url`, `timeToFirstByte`, `resourceLoadDelay`, `resourceLoadDuration`, `elementRenderDelay`, `navigationEntry`, `lcpResourceEntry`, `lcpEntry`. v6.1.0 added a Resource Timing buffer (`resourceBufferSize`, default 50) so the LCP resource entry is still available. — [web-vitals README](https://github.com/GoogleChrome/web-vitals); [CHANGELOG](https://raw.githubusercontent.com/GoogleChrome/web-vitals/main/CHANGELOG.md)
- PaintTimingMixin adds `paintTime` and `presentationTime` to paint timing, element timing, LCP and LoAF:
  - Chrome's Intent to Ship listed desktop/Android M144.
  - Firefox shipped the mixin first, with `presentationTime` null.
  - Chrome 145 would expose `paintTime` for LCP.
  - `presentationTime` is implementation-defined and may be null.
  — [blink-dev I2S](https://groups.google.com/a/chromium.org/g/blink-dev/c/SfDA0lo12iw); [Mozilla intent](https://groups.google.com/a/mozilla.org/g/dev-platform/c/qgIwfY6GsnU); [web.dev blog](https://web.dev/blog/lcp-and-inp-are-now-baseline-newly-available); [MDN presentationTime](https://developer.mozilla.org/docs/Web/API/PerformancePaintTiming/presentationTime)
- Container Timing:
  - Origin trial runs Chrome 148–153 (announced May 1, 2026), and it was behind a flag in 147. Edge has a separate OT expiring Oct 6, 2026.
  - Bloomberg developed it and Igalia implemented it in Chrome.
  - Chrome warns not to feature-detect via `PerformanceObserver.supportedEntryTypes`, because that list is frozen on first access, before the OT token applies.
  — [Chrome blog](https://developer.chrome.com/blog/container-timing-origin-trial); [Intent to Experiment](https://groups.google.com/a/chromium.org/g/blink-dev/c/1uvAGNd2uME); [Edge OT](https://developer.microsoft.com/en-us/microsoft-edge/origin-trials/trials/79fd2cd8-2283-4ed8-a472-4a8281a73d86)

### Inferences
- Quicktrace should store both `paintTime` and `presentationTime` when they exist. Use `presentationTime ?? paintTime ?? renderTime ?? loadTime` as the paint timestamp, and show the paint-to-presentation gap, which is GPU/compositor time.
- In Safari and Firefox, hide CLS or mark it "N/A" rather than showing 0.

### Gaps
- `LayoutShift.sources[]` details were not verified in this pass: `LayoutShiftAttribution {node, previousRect, currentRect}` with at most 5 sources, prioritized by impact (UNVERIFIED; see https://wicg.github.io/layout-instability/).
- Element Timing details were not verified: the `elementtiming` attribute; entries for images and text with `identifier`, `renderTime`, `loadTime`, `naturalWidth`/`Height`; Chromium-only (UNVERIFIED). Cross-origin images without `Timing-Allow-Origin` historically report `renderTime` 0 or coarsened (UNVERIFIED).
- The Container Timing entry shape was not fetched: the `containertiming` attribute and fields such as `size`, `lastPaintedElement` and `identifier` (UNVERIFIED).

## JS Self-Profiling API

### Takeaway
It is still a WICG draft and Chromium-only (Chrome 94+, UNVERIFIED version). MDN marks it experimental and not Baseline. The spec now prefers the Document-Policy `js-profiling-mode` (`eager`/`lazy`) over the deprecated boolean `js-profiling`. In practice the sample floor is 10 ms on Mac, Linux and Android, and 16 ms on Windows.

### Cited Findings
- `new Profiler({sampleInterval, maxBufferSize})`:
  - A negative `sampleInterval` throws `RangeError`, and the UA may use the next lowest supported interval.
  - `stop()` returns `Promise<ProfilerTrace>`. Calling it again rejects with `InvalidStateError`.
  - A full buffer fires `samplebufferfull` and stops the profiler.
  — [JS Self-Profiling spec](https://wicg.github.io/js-self-profiling/)
- Trace format: `resources` (array of URLs); `frames` `{name, resourceId, line, column}`; `stacks` `{parentId, frameId}`; `samples` `{timestamp, stackId, marker?}`. — [spec](https://wicg.github.io/js-self-profiling/)
- Markers: `script`, `gc`, `style`, `layout`, `paint`, `other`. Without cross-origin isolation, only `style` and `layout` are exposed. — [spec](https://wicg.github.io/js-self-profiling/)
- Document Policy: `js-profiling-mode` = `"eager"` or `"lazy"`. If it is unset, the deprecated boolean `js-profiling` is checked, and `NotAllowedError` is thrown if profiling is not allowed. — [spec](https://wicg.github.io/js-self-profiling/)
- Only functions from same-origin scripts appear as frames. Cross-origin script functions are excluded, even when served with CORS. Built-ins appear only when called from same-origin code. Cross-origin iframes are not observable. — [spec](https://wicg.github.io/js-self-profiling/)
- Measured floor (Chrome 96+): Windows desktop 16 ms; Mac, Linux and Android 10 ms. Requesting 1 ms still gives 16 ms on Windows. — [NicJ, JS Self-Profiling in practice](https://nicj.net/js-self-profiling-api-in-practice/)
- MDN status: experimental and not Baseline. Guidance: sample intermittently (for example 5 s out of every 60), process traces in a worker, aggregate before sending, and apply source maps to minified code. — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/JS_Self-Profiling_API)

### Inferences
- If Quicktrace documents only `Document-Policy: js-profiling`, it should also document `js-profiling-mode=lazy|eager`, and feature-detect at runtime by catching `NotAllowedError`.
- The overlay should show the effective interval, computed from deltas between sample timestamps, not the requested one.
- Correlate LoAF `scripts[]` time windows with profiler samples to get call stacks inside long scripts. This works only for same-origin code.
- Since markers expose only `style` and `layout` without COOP/COEP, a `gc` or `paint` breakdown needs cross-origin isolation.

### Gaps
- I found no published overhead benchmarks for the profiler.
- I did not confirm the Chrome version that introduced `js-profiling-mode`, or whether `lazy` mode has shipped.
- No Firefox or WebKit position was confirmed in this pass.

## Soft Navigations API

### Takeaway
The final origin trial ran Chrome 147–149 (blog post Apr 20, 2026). An Intent to Ship for `PerformanceSoftNavigation` and InteractionContentfulPaint was posted June 23, 2026 and got an LGTM. web-vitals v6 treats it as shipped in Chromium 151+. Each entry now carries a `navigationId`, which lets you slice LCP, INP and CLS per SPA route.

### Cited Findings
- Final OT: Chrome 147 to 149, with a launch planned "later this year" (2026). — [Chrome blog](https://developer.chrome.com/blog/final-soft-navigations-origin-trial)
- `soft-navigation` entry fields: `interactionId` (the triggering interaction), `navigationId`, `name` (the new URL), paint timings for the soft-nav FCP, and `largestInteractionContentfulPaint`. — [Chrome blog](https://developer.chrome.com/blog/final-soft-navigations-origin-trial)
- `interaction-contentful-paint` entries report progressively larger contentful paints after any interaction, not only soft navigations. — [Chrome blog](https://developer.chrome.com/blog/final-soft-navigations-origin-trial)
- `navigationId` is added to `largest-contentful-paint`, `interaction-contentful-paint`, `event`, `layout-shift` and other entries. Per-route metrics:
  - LCP = ICP entries for that navigation.
  - INP and CLS = `event`/`layout-shift` entries sliced at `soft-navigation` boundaries.
  - FCP = the paint timing on the soft-nav entry.
  — [Chrome blog](https://developer.chrome.com/blog/final-soft-navigations-origin-trial)
- Heuristic: a user interaction, a visible contentful paint, and a URL change (which may happen before, during or after the interaction). `replaceState` now counts. — [Chrome blog](https://developer.chrome.com/blog/final-soft-navigations-origin-trial)
- The DevTools Performance panel shows soft-nav markers from Chrome 145 without any flag. — [Chrome blog](https://developer.chrome.com/blog/final-soft-navigations-origin-trial)
- Intent to Ship, June 23, 2026, ships enabled for all users. — [blink-dev I2S](https://groups.google.com/a/chromium.org/g/blink-dev/c/BfSsaY2b_y8/m/ioItMWpYAgAJ)
- web-vitals behavior with `reportSoftNavs: true`:
  - Requires Chromium 151+.
  - TTFB is 0, and FCP/LCP are measured after the navigation. INP and CLS reset.
  - `navigationType: 'soft-navigation'` and `navigationURL` are set.
  - Enabling it finalizes the hard-navigation CLS/INP at the first soft nav.
  — [web-vitals README](https://github.com/GoogleChrome/web-vitals)

### Inferences
- Quicktrace's per-route mode should observe `soft-navigation` and `interaction-contentful-paint`, and bucket every entry by `navigationId`. Where those are unsupported, fall back to History API hooks and clearly label the result as an approximation.
- Feature-detect with `PerformanceObserver.supportedEntryTypes.includes('soft-navigation')`. Because of the frozen-list caveat Chrome raised for OT features, check once after load.

### Gaps
- No Chrome release note confirms that soft navigations shipped in stable 151. That version comes from web-vitals' stated requirement.
- I did not confirm whether a `startTime`/`duration` definition exists on the entry, or the exact interface name. The blog says `SoftNavigationEntry` and the I2S says `PerformanceSoftNavigation`.
- No Firefox or WebKit position was found.

## web-vitals library attribution (v4 → v6)

### Takeaway
The current line is v6 (v6.2.3, Oct 5, 2026). v6.0.0 (Jul 21, 2026) added soft navigations and changed the `includeProcessedEventEntries` default to false. v5 removed `onFID` and added LoAF longest-script and bucket attribution, plus custom target generation (`generateTarget`).

### Cited Findings
- INP attribution fields: `interactionTarget`, `interactionTime`, `interactionType`, `nextPaintTime`, `processedEventEntries`, `inputDelay`, `processingDuration`, `presentationDelay`, `loadState`, `longAnimationFrameEntries`, `longestScript`, `totalScriptDuration`, `totalStyleAndLayoutDuration`, `totalPaintDuration`, `totalUnattributedDuration`. INP options: `durationThreshold`, `includeProcessedEventEntries`. — [web-vitals README](https://github.com/GoogleChrome/web-vitals)
- CLS attribution fields: `largestShiftTarget`, `largestShiftTime`, `largestShiftValue`, `largestShiftEntry`, `largestShiftSource`, `loadState`. — [README](https://github.com/GoogleChrome/web-vitals)
- FCP attribution fields: `timeToFirstByte`, `firstByteToFCP`, `loadState`, `fcpEntry`, `navigationEntry`. TTFB attribution fields: `waitingDuration`, `cacheDuration`, `dnsDuration`, `connectionDuration`, `requestDuration`, `navigationEntry`. — [README](https://github.com/GoogleChrome/web-vitals)
- `generateTarget` customizes the selector strings for CLS, INP and LCP. The attribution build adds about 1.5 KB brotli. — [README](https://github.com/GoogleChrome/web-vitals)
- Selected changelog entries:
  - v4.0.0 (2024-05-13): INP breakdown and LoAF; `resourceLoadTime` renamed to `resourceLoadDuration`; TTFB `*Time` renamed to `*Duration`.
  - v5.0.0 (2025-05-07): `onFID` removed; Baseline Widely available browser policy; INP longest script and buckets; custom targets; sorted classes in selectors.
  - v5.2.0 (2026-03-25): `includeProcessedEventEntries` added.
  - v6.0.0 (2026-07-21): soft navigations; `includeProcessedEventEntries` default changed to false; bfcache support for small INP.
  - v6.1.0: Resource Timing buffer for LCP.
  - v6.2.1: fixed negative `inputDelay`.
  - v6.2.2: capped pending LoAFs (memory leak).
  - v6.2.3: fixed negative `resourceLoadDuration`, plus an INP memory leak.
  — [CHANGELOG](https://raw.githubusercontent.com/GoogleChrome/web-vitals/main/CHANGELOG.md)

### Inferences
- If Quicktrace pins web-vitals v4 or v5, upgrade to ≥6.2.3. It fixes negative-duration bugs and LoAF and INP memory leaks, which matter for a long-lived overlay. Code that reads `processedEventEntries` must pass `includeProcessedEventEntries: true` on v6.
- Quicktrace's own LoAF/INP join should copy web-vitals' clipping logic: assign each script's time to a subpart, and cap pending LoAFs to bound memory.

### Gaps
- I did not verify `generateTarget`'s exact signature. The README names the option, but the changelog only says "custom targets".

## Other useful APIs

### Takeaway
`scheduler.yield` is in Chrome 129+ and Firefox 142+, but not Safari. The other listed APIs were not researched in depth in this pass; see Gaps.

### Cited Findings
- `scheduler.yield`: Chrome/Edge 129, Firefox 142, Safari not supported (through 26.x/27 per caniuse). Not Baseline. — [caniuse](https://caniuse.com/mdn-api_scheduler_yield); [Chrome blog](https://developer.chrome.com/blog/use-scheduler-yield)
- Container Timing feature detection: `supportedEntryTypes` is frozen on first use. This affects any OT-gated entry type. — [Chrome blog](https://developer.chrome.com/blog/container-timing-origin-trial)

### Inferences
- An overlay that recommends fixes can suggest `scheduler.yield` with a `setTimeout`/`postTask` fallback for Safari.

### Gaps (UNVERIFIED, not researched this pass)
- **Server-Timing:** `serverTiming[]` on Navigation and Resource entries (`name`, `duration`, `description`). Cross-origin entries need `Timing-Allow-Origin`.
- **Resource Timing:**
  - `renderBlockingStatus` (`blocking` / `non-blocking`) is Chromium-only.
  - `responseStatus`, `deliveryType`, `initiatorType`, `firstInterimResponseStart`.
  - The default buffer is 250 entries, adjustable with `setResourceTimingBufferSize`.
- **PerformanceObserver `buffered`:** buffers are bounded per type. Commonly cited limits are 150 for event, 250 for resource and 1 for first-input/LCP; check the spec registry at https://w3c.github.io/timing-entrytypes-registry/.
- **Compute Pressure** (`PressureObserver`, Chrome 125+) and **`performance.measureUserAgentSpecificMemory()`** (Chrome, requires cross-origin isolation): status not verified.
- **`performance.mark`/`measure` `detail.devtools`:** the DevTools extensibility API that adds custom tracks in the Chrome Performance panel. Status not verified.
- **Navigation Timing:** `activationStart` (prerender), `notRestoredReasons` (bfcache), and `confidence` were not verified.
