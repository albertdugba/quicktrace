import type { Capabilities } from '@quicktrace/protocol'

type ReactCapabilities = NonNullable<Capabilities['react']>
type BrowserCapabilities = Capabilities['browser']

const INFLATED = 'timings are inflated, so compare before and after rather than reading them as production numbers.'

/** `React 19.1 ` or `React ` → no double space when the version is unknown. */
const reactName = (react: ReactCapabilities) => (react.version ? `React ${react.version}` : 'React')

const REACT_BUILD_LINES: Record<ReactCapabilities['build'], (react: ReactCapabilities) => string> = {
  development: (react) => `${reactName(react)} development build: ${INFLATED}`,
  profiling: (react) => `${reactName(react)} profiling build: timings are close to production.`,
  production: () => 'React production build: component render times are not available, only render counts.',
}

function buildLines(capabilities: Capabilities): string[] {
  const react = capabilities.react
  if (!react) return capabilities.build === 'development' ? [`Development build: ${INFLATED}`] : []

  const lines = [REACT_BUILD_LINES[react.build](react)]

  if (react.build === 'development' && react.strictMode) {
    lines.push('StrictMode is on: React renders components twice in development, which adds to render times.')
  }
  if (react.compiler) lines.push('React Compiler is active on some components: they are memoised automatically.')

  return lines
}

function browserLine(browser: BrowserCapabilities): string {
  const missing = [
    !browser.layoutShift && 'layout shifts (CLS)',
    !browser.longAnimationFrames && 'long frames',
    !browser.eventTiming && 'interaction timing',
  ].filter(Boolean)
  if (!missing.length) return `Measured in ${browser.name}.`
  return `${browser.name}: ${missing.join(', ')} can't be measured in this browser.`
}

const routesLine = (browser: BrowserCapabilities) =>
  browser.softNavigations
    ? 'Per-page metrics come from the browser’s soft-navigation entries.'
    : 'Per-page metrics are split by URL changes (this browser has no soft-navigation entries), so work right at a navigation can land on either page.'

const profilerLine = ({ profiler }: Capabilities) =>
  profiler.active
    ? `CPU sampled every ${profiler.sampleIntervalMs ?? 10}ms, so function times are estimates to about that resolution.`
    : 'CPU sampling is off (the page needs a Document-Policy: js-profiling header), so hot functions are not available.'

/** Plain statements about how the numbers were measured, most important first. */
export function describeConditions(capabilities: Capabilities): string[] {
  return [
    ...buildLines(capabilities),
    browserLine(capabilities.browser),
    routesLine(capabilities.browser),
    profilerLine(capabilities),
  ]
}
