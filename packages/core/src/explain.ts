import type { IssueKind } from '@quicktrace/protocol'

export interface Explanation {
  label: string
  why: string
  fixes: string[]
}

/** Plain-language context shown in the panel and included in AI prompts. */
export const EXPLAIN: Record<IssueKind, Explanation> = {
  'slow-interaction': {
    label: 'Slow interaction',
    why: 'The page took too long to show a response after the user clicked, tapped or typed. This is what INP measures.',
    fixes: [
      'Do the minimum in the event handler, then yield (`await scheduler.yield()` or `setTimeout`) before heavy work.',
      'Move expensive computation off the main thread (Web Worker) or memoise it.',
      'Avoid synchronous layout reads after DOM writes inside the handler.',
      'If presentation delay dominates, reduce the DOM/style work the update triggers.',
    ],
  },
  'layout-shift': {
    label: 'Layout shift',
    why: 'Visible content moved without the user causing it, which makes people misclick and lose their place. This feeds CLS.',
    fixes: [
      'Reserve space for late content: set width/height or `aspect-ratio` on images, embeds and ad slots.',
      'Insert banners and notices below the fold or in reserved slots, not above existing content.',
      'Animate with `transform` instead of properties that change layout (top, height, margin).',
      'Use `font-display: optional` or size-adjusted fallback fonts to avoid text reflow.',
    ],
  },
  'slow-lcp': {
    label: 'Slow largest paint',
    why: 'The main content of the page appeared late. This is LCP, the loading Core Web Vital.',
    fixes: [
      'If the LCP element is an image: preload it, add `fetchpriority="high"`, never lazy-load it, serve a smaller format.',
      'Cut render-blocking CSS/JS in front of it.',
      'Render the element in the initial HTML instead of after client-side data fetching.',
    ],
  },
  'long-frame': {
    label: 'Long frame',
    why: 'The main thread was busy long enough to block input and rendering. Anything the user does during this time feels frozen.',
    fixes: [
      'Break the work into smaller chunks and yield between them.',
      'Defer non-urgent work with `requestIdleCallback` or lazy initialisation.',
      'Check the listed scripts: the longest one is usually the culprit.',
    ],
  },
  'forced-reflow': {
    label: 'Forced reflow',
    why: 'Code read layout (offsetHeight, getBoundingClientRect, getComputedStyle…) right after changing the DOM, forcing the browser to calculate layout synchronously, often repeatedly in a loop (layout thrashing).',
    fixes: [
      'Batch all reads first, then all writes.',
      'Cache measured values instead of re-reading them inside loops.',
      'Use ResizeObserver/IntersectionObserver instead of polling layout.',
    ],
  },
  'heavy-resource': {
    label: 'Heavy asset',
    why: 'A large download delays loading, costs users data and competes with more important resources.',
    fixes: [
      'Images: compress, resize to display size, use AVIF/WebP, add `srcset`/`sizes`.',
      'Scripts: code-split, lazy-load routes and rarely used components, check for duplicate or oversized dependencies.',
      'Fonts: subset and serve WOFF2.',
    ],
  },
  'oversized-image': {
    label: 'Oversized image',
    why: 'The image has far more pixels than it is displayed at, so bytes and decode time are wasted.',
    fixes: [
      'Resize the source to the suggested width (or 2× for high-DPI).',
      'Provide `srcset` and `sizes` so the browser picks a fitting file.',
    ],
  },
  'slow-render': {
    label: 'Slow render',
    why: 'Components spent long enough rendering in one update to delay the next frame. Usually many components re-render when only a few needed to.',
    fixes: [
      'Move the state that changed closer to the components that use it, so less of the tree re-renders.',
      'Memoise expensive children (`memo`, `useMemo`) and keep their props stable (`useCallback`, stable objects).',
      'Virtualise long lists so only visible rows render.',
      'Defer non-urgent updates with `useDeferredValue` or `startTransition`.',
    ],
  },
  'render-blocking': {
    label: 'Render-blocking',
    why: 'The browser could not paint anything until this resource finished loading.',
    fixes: [
      'Inline critical CSS and load the rest asynchronously.',
      'Add `defer` or `type="module"` to scripts in <head>.',
      'Preconnect to third-party origins or self-host the resource.',
    ],
  },
}
