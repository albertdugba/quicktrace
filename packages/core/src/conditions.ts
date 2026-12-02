import type { Capabilities } from '@quicktrace/protocol'

/** Plain statements about how the numbers were measured, most important first. */
export function describeConditions(c: Capabilities): string[] {
  const lines: string[] = []
  const r = c.react
  if (r) {
    if (r.build === 'development') {
      lines.push(`React ${r.version ?? ''} development build: timings are inflated, so compare before and after rather than reading them as production numbers.`.replace('  ', ' '))
      if (r.strictMode) lines.push('StrictMode is on: React renders components twice in development, which adds to render times.')
    } else if (r.build === 'profiling') {
      lines.push(`React ${r.version ?? ''} profiling build: timings are close to production.`.replace('  ', ' '))
    } else {
      lines.push('React production build: component render times are not available, only render counts.')
    }
    if (r.compiler) lines.push('React Compiler is active on some components: they are memoised automatically.')
  } else if (c.build === 'development') {
    lines.push('Development build: timings are inflated, so compare before and after rather than reading them as production numbers.')
  }
  const b = c.browser
  const missing = [!b.layoutShift && 'layout shifts (CLS)', !b.longAnimationFrames && 'long frames', !b.eventTiming && 'interaction timing'].filter(Boolean)
  lines.push(missing.length ? `${b.name}: ${missing.join(', ')} can't be measured in this browser.` : `Measured in ${b.name}.`)
  lines.push(
    b.softNavigations
      ? 'Per-page metrics come from the browser’s soft-navigation entries.'
      : 'Per-page metrics are split by URL changes (this browser has no soft-navigation entries), so work right at a navigation can land on either page.',
  )
  lines.push(
    c.profiler.active
      ? `CPU sampled every ${c.profiler.sampleIntervalMs ?? 10}ms, so function times are estimates to about that resolution.`
      : 'CPU sampling is off (the page needs a Document-Policy: js-profiling header), so hot functions are not available.',
  )
  return lines
}
