import type { Capabilities } from '@quicktrace/protocol'
import { supports } from './loaf'
import type { Sampler } from './profiler'

function browserName(): Capabilities['browser']['name'] {
  const brands =
    (navigator as { userAgentData?: { brands?: Array<{ brand: string }> } }).userAgentData?.brands?.map(
      (brand) => brand.brand,
    ) ?? []
  if (brands.includes('Microsoft Edge')) return 'Edge'
  if (brands.includes('Google Chrome') || brands.includes('Chromium')) return 'Chrome'

  const userAgent = navigator.userAgent
  if (/Firefox\//.test(userAgent)) return 'Firefox'
  if (/Edg\//.test(userAgent)) return 'Edge'
  if (/Chrome\//.test(userAgent)) return 'Chrome'
  if (/Safari\//.test(userAgent)) return 'Safari'

  return 'Other'
}

export function detectCapabilities(sampler: Sampler | null): Capabilities {
  const mode = globalThis.__QUICKTRACE_CONFIG__?.mode
  return {
    build: mode === 'development' || mode === 'production' ? mode : 'unknown',
    browser: {
      name: browserName(),
      eventTiming: supports('event'),
      layoutShift: supports('layout-shift'),
      longAnimationFrames: supports('long-animation-frame'),
      softNavigations: supports('soft-navigation'),
    },
    profiler: { active: !!sampler, sampleIntervalMs: sampler?.interval() },
  }
}
