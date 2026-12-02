import type { DocLink } from '../docs'

export interface MetricDoc {
  name: string
  full: string
  description: string
  /** Thresholds as shown: good / needs improvement / poor. */
  thresholds: [string, string, string]
  links: DocLink[]
}

const MDN = 'https://developer.mozilla.org/en-US/docs'

export const METRIC_DOCS: Record<'inp' | 'cls' | 'lcp', MetricDoc> = {
  inp: {
    name: 'INP',
    full: 'Interaction to Next Paint',
    description:
      'How quickly the page responds to clicks, taps and key presses. Here: the slowest interaction seen on this page.',
    thresholds: ['≤ 200ms', '≤ 500ms', '> 500ms'],
    links: [
      {
        title: 'Interaction to Next Paint',
        url: 'https://web.dev/articles/inp',
        source: 'web.dev',
        summary: 'What INP measures and why.',
      },
      {
        title: 'PerformanceEventTiming',
        url: `${MDN}/Web/API/PerformanceEventTiming`,
        source: 'MDN',
        summary: 'The underlying API.',
      },
    ],
  },
  cls: {
    name: 'CLS',
    full: 'Cumulative Layout Shift',
    description:
      'How much visible content moves unexpectedly. Here: the shifts during your current visit to this page.',
    thresholds: ['≤ 0.1', '≤ 0.25', '> 0.25'],
    links: [
      {
        title: 'Cumulative Layout Shift',
        url: 'https://web.dev/articles/cls',
        source: 'web.dev',
        summary: 'What CLS measures and why.',
      },
      { title: 'LayoutShift', url: `${MDN}/Web/API/LayoutShift`, source: 'MDN', summary: 'The underlying API.' },
    ],
  },
  lcp: {
    name: 'LCP',
    full: 'Largest Contentful Paint',
    description:
      'How long until the main content appears. Measured on the first page load and, in Chromium with soft navigations, after each client-side navigation (timed from the click).',
    thresholds: ['≤ 2.5s', '≤ 4s', '> 4s'],
    links: [
      {
        title: 'Largest Contentful Paint',
        url: 'https://web.dev/articles/lcp',
        source: 'web.dev',
        summary: 'What LCP measures and why.',
      },
      {
        title: 'LargestContentfulPaint',
        url: `${MDN}/Web/API/LargestContentfulPaint`,
        source: 'MDN',
        summary: 'The underlying API.',
      },
    ],
  },
}
