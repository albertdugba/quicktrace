import type { Capabilities } from '@quicktrace/protocol'

/** Plain statements about how the numbers were measured, most important first. */
export function describeConditions(capabilities: Capabilities): string[] {
  const lines: string[] = []
  const react = capabilities.react
  if (react) {
    if (react.build === 'development') {
      lines.push(
        `React ${react.version ?? ''} development build: timings are inflated, so compare before and after rather than reading them as production numbers.`.replace(
          '  ',
          ' ',
        ),
      )
      if (react.strictMode)
        lines.push('StrictMode is on: React renders components twice in development, which adds to render times.')
    } else if (react.build === 'profiling') {
      lines.push(`React ${react.version ?? ''} profiling build: timings are close to production.`.replace('  ', ' '))
    } else {
      lines.push('React production build: component render times are not available, only render counts.')
    }
    if (react.compiler) lines.push('React Compiler is active on some components: they are memoised automatically.')
  } else if (capabilities.build === 'development') {
    lines.push(
      'Development build: timings are inflated, so compare before and after rather than reading them as production numbers.',
    )
  }
  const browser = capabilities.browser
  const missing = [
    !browser.layoutShift && 'layout shifts (CLS)',
    !browser.longAnimationFrames && 'long frames',
    !browser.eventTiming && 'interaction timing',
  ].filter(Boolean)
  lines.push(
    missing.length
      ? `${browser.name}: ${missing.join(', ')} can't be measured in this browser.`
      : `Measured in ${browser.name}.`,
  )
  lines.push(
    browser.softNavigations
      ? 'Per-page metrics come from the browser’s soft-navigation entries.'
      : 'Per-page metrics are split by URL changes (this browser has no soft-navigation entries), so work right at a navigation can land on either page.',
  )
  lines.push(
    capabilities.profiler.active
      ? `CPU sampled every ${capabilities.profiler.sampleIntervalMs ?? 10}ms, so function times are estimates to about that resolution.`
      : 'CPU sampling is off (the page needs a Document-Policy: js-profiling header), so hot functions are not available.',
  )
  return lines
}
