import type { IssueKind } from '@quicktrace/protocol'

/** A reference worth reading for an issue: guidance (web.dev, Chrome) or API docs (MDN). */
export interface DocLink {
  title: string
  url: string
  source: 'web.dev' | 'MDN' | 'Chrome' | 'React'
  /** One line on what the reader will get from it. */
  summary: string
}

const MDN = 'https://developer.mozilla.org/en-US/docs'

/**
 * Hand-picked references per issue kind, most useful first. Every URL was
 * checked to resolve when this list was written.
 */
export const DOCS: Record<IssueKind, DocLink[]> = {
  'slow-interaction': [
    { title: 'Optimize Interaction to Next Paint', url: 'https://web.dev/articles/optimize-inp', source: 'web.dev', summary: 'Find what delays the next frame after a click or key press, and how to break it up.' },
    { title: 'Optimize long tasks', url: 'https://web.dev/articles/optimize-long-tasks', source: 'web.dev', summary: 'Yielding to the main thread so input can be handled sooner.' },
    { title: 'scheduler.yield()', url: `${MDN}/Web/API/Scheduler/yield`, source: 'MDN', summary: 'API reference for yielding mid-task without losing your place in line.' },
    { title: 'PerformanceEventTiming', url: `${MDN}/Web/API/PerformanceEventTiming`, source: 'MDN', summary: 'The Event Timing entries this measurement comes from.' },
  ],
  'long-frame': [
    { title: 'Optimize long tasks', url: 'https://web.dev/articles/optimize-long-tasks', source: 'web.dev', summary: 'Strategies for splitting work so the main thread stays responsive.' },
    { title: 'Long Animation Frames API', url: 'https://developer.chrome.com/docs/web-platform/long-animation-frames', source: 'Chrome', summary: 'How long frames are measured and how to read the script attribution.' },
    { title: 'PerformanceLongAnimationFrameTiming', url: `${MDN}/Web/API/PerformanceLongAnimationFrameTiming`, source: 'MDN', summary: 'API reference for the entries behind this issue.' },
  ],
  'forced-reflow': [
    { title: 'Avoid layout thrashing', url: 'https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing', source: 'web.dev', summary: 'Why reading layout after a write is expensive, and how to batch reads and writes.' },
    { title: 'Reflow', url: `${MDN}/Glossary/Reflow`, source: 'MDN', summary: 'What a reflow is and what triggers one.' },
    { title: 'ResizeObserver', url: `${MDN}/Web/API/ResizeObserver`, source: 'MDN', summary: 'React to size changes without polling layout properties.' },
  ],
  'layout-shift': [
    { title: 'Optimize Cumulative Layout Shift', url: 'https://web.dev/articles/optimize-cls', source: 'web.dev', summary: 'The common causes of layout shifts and how to reserve space for late content.' },
    { title: 'aspect-ratio', url: `${MDN}/Web/CSS/Reference/Properties/aspect-ratio`, source: 'MDN', summary: 'Reserve an element’s space before its content loads.' },
    { title: 'LayoutShift', url: `${MDN}/Web/API/LayoutShift`, source: 'MDN', summary: 'The Layout Instability entries this measurement comes from.' },
  ],
  'slow-lcp': [
    { title: 'Optimize Largest Contentful Paint', url: 'https://web.dev/articles/optimize-lcp', source: 'web.dev', summary: 'Break LCP into its parts and fix the slowest one.' },
    { title: 'fetchpriority', url: `${MDN}/Web/HTML/Reference/Attributes/fetchpriority`, source: 'MDN', summary: 'Tell the browser your LCP image matters most.' },
    { title: 'LargestContentfulPaint', url: `${MDN}/Web/API/LargestContentfulPaint`, source: 'MDN', summary: 'API reference for the LCP entries.' },
  ],
  'render-blocking': [
    { title: 'Eliminate render-blocking resources', url: 'https://developer.chrome.com/docs/lighthouse/performance/render-blocking-resources', source: 'Chrome', summary: 'Inline what’s critical, defer the rest.' },
    { title: 'rel=preload', url: `${MDN}/Web/HTML/Reference/Attributes/rel/preload`, source: 'MDN', summary: 'Fetch critical resources early without blocking rendering.' },
    { title: 'renderBlockingStatus', url: `${MDN}/Web/API/PerformanceResourceTiming/renderBlockingStatus`, source: 'MDN', summary: 'How the browser reports which resources blocked rendering.' },
  ],
  'oversized-image': [
    { title: 'Serve responsive images', url: 'https://web.dev/articles/serve-responsive-images', source: 'web.dev', summary: 'Generate sizes and let the browser pick with srcset.' },
    { title: 'Responsive images', url: `${MDN}/Web/HTML/Guides/Responsive_images`, source: 'MDN', summary: 'A guide to srcset and sizes, with examples.' },
  ],
  'heavy-resource': [
    { title: 'Avoid enormous network payloads', url: 'https://developer.chrome.com/docs/lighthouse/performance/total-byte-weight', source: 'Chrome', summary: 'Why page weight matters and the main ways to cut it.' },
    { title: 'Image performance', url: 'https://web.dev/learn/performance/image-performance', source: 'web.dev', summary: 'Formats, compression and sizing for images.' },
    { title: 'Code splitting', url: 'https://web.dev/articles/reduce-javascript-payloads-with-code-splitting', source: 'web.dev', summary: 'Ship less JavaScript up front by loading it when needed.' },
    { title: 'Font best practices', url: 'https://web.dev/articles/font-best-practices', source: 'web.dev', summary: 'Subsetting, formats and loading strategies for web fonts.' },
  ],
  'slow-render': [
    { title: 'Render and commit', url: 'https://react.dev/learn/render-and-commit', source: 'React', summary: 'What triggers a render and how updates move down the tree.' },
    { title: 'memo', url: 'https://react.dev/reference/react/memo', source: 'React', summary: 'Skip re-rendering a component when its props haven’t changed.' },
    { title: 'useDeferredValue', url: 'https://react.dev/reference/react/useDeferredValue', source: 'React', summary: 'Keep input responsive while a slow part of the UI catches up.' },
  ],
}

/** For heavy downloads, put the guide for that kind of file first. */
export function docsFor(kind: IssueKind, resourceType?: string): DocLink[] {
  const list = DOCS[kind]
  if (kind !== 'heavy-resource' || !resourceType) return list
  const preferred = { image: 'Image performance', script: 'Code splitting', font: 'Font best practices' }[resourceType]
  return preferred ? [...list].sort((a, b) => Number(b.title === preferred) - Number(a.title === preferred)) : list
}

export interface MetricDoc {
  name: string
  full: string
  description: string
  /** Thresholds as shown: good / needs improvement / poor. */
  thresholds: [string, string, string]
  links: DocLink[]
}

export const METRIC_DOCS: Record<'inp' | 'cls' | 'lcp', MetricDoc> = {
  inp: {
    name: 'INP',
    full: 'Interaction to Next Paint',
    description: 'How quickly the page responds to clicks, taps and key presses. Here: the slowest interaction seen on this page.',
    thresholds: ['≤ 200ms', '≤ 500ms', '> 500ms'],
    links: [
      { title: 'Interaction to Next Paint', url: 'https://web.dev/articles/inp', source: 'web.dev', summary: 'What INP measures and why.' },
      { title: 'PerformanceEventTiming', url: `${MDN}/Web/API/PerformanceEventTiming`, source: 'MDN', summary: 'The underlying API.' },
    ],
  },
  cls: {
    name: 'CLS',
    full: 'Cumulative Layout Shift',
    description: 'How much visible content moves unexpectedly. Here: the shifts during your current visit to this page.',
    thresholds: ['≤ 0.1', '≤ 0.25', '> 0.25'],
    links: [
      { title: 'Cumulative Layout Shift', url: 'https://web.dev/articles/cls', source: 'web.dev', summary: 'What CLS measures and why.' },
      { title: 'LayoutShift', url: `${MDN}/Web/API/LayoutShift`, source: 'MDN', summary: 'The underlying API.' },
    ],
  },
  lcp: {
    name: 'LCP',
    full: 'Largest Contentful Paint',
    description: 'How long until the main content appears. Measured on the first page load and, in Chromium with soft navigations, after each client-side navigation (timed from the click).',
    thresholds: ['≤ 2.5s', '≤ 4s', '> 4s'],
    links: [
      { title: 'Largest Contentful Paint', url: 'https://web.dev/articles/lcp', source: 'web.dev', summary: 'What LCP measures and why.' },
      { title: 'LargestContentfulPaint', url: `${MDN}/Web/API/LargestContentfulPaint`, source: 'MDN', summary: 'The underlying API.' },
    ],
  },
}
