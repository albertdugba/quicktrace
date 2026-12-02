import { cleanURL, elementRef, isOwnNode } from '../dom'
import type { ResourceEntry } from '../loaf'
import { supports } from '../loaf'
import { routes } from '../routes'
import type { CollectorContext } from './context'

type AssetType = 'image' | 'script' | 'font' | 'stylesheet' | 'media'

const OWN_URL = /(@quicktrace|quicktrace\/packages|node_modules\/quicktrace)/

function assetType(entry: ResourceEntry): AssetType | null {
  const path = entry.name.split('?')[0]!.toLowerCase()
  if (/\.(woff2?|ttf|otf)$/.test(path)) return 'font'
  if (/\.(png|jpe?g|gif|webp|avif|svg|bmp)$/.test(path) || entry.initiatorType === 'img') return 'image'
  if (/\.(mp4|webm|mov|mp3)$/.test(path) || entry.initiatorType === 'video') return 'media'
  if (/\.css$/.test(path) || (entry.initiatorType === 'link' && /css/.test(path))) return 'stylesheet'
  if (/\.(m?js|ts|tsx|jsx)$/.test(path) || entry.initiatorType === 'script') return 'script'
  return null
}

function findImage(url: string): HTMLImageElement | undefined {
  return [...document.images].find((img) => img.currentSrc === url || img.src === url)
}

function idle(fn: () => void) {
  if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 2000 })
  else setTimeout(fn, 200)
}

/** Heavy downloads, render-blocking resources and images far bigger than displayed. */
export function collectAssets(ctx: CollectorContext): () => void {
  const sizes = new Map<string, number>()
  let scanQueued = false

  function onResource(entry: ResourceEntry) {
    if (OWN_URL.test(entry.name)) return
    const type = assetType(entry)
    const bytes = entry.encodedBodySize || entry.transferSize || entry.decodedBodySize
    if (type === 'image') sizes.set(entry.name, bytes)
    const url = cleanURL(entry.name)

    // Dev servers serve dependencies unminified, so their sizes say nothing about production.
    const devBundle =
      /\/node_modules\/|\/\.vite\/deps\/|\/@vite\/|\/@react-refresh/.test(entry.name) ||
      // Bundling dev servers (Angular CLI, webpack) serve unminified chunks from localhost.
      globalThis.__QUICKTRACE_CONFIG__?.mode === 'development' ||
      /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname)
    if (type && bytes && !((type === 'script' || type === 'stylesheet') && devBundle)) {
      const img = type === 'image' ? findImage(entry.name) : undefined
      ctx.store.report(
        {
          fingerprint: `heavy-resource|${url}`,
          kind: 'heavy-resource',
          title: `Heavy ${type}: ${url.split('/').pop() || url}`,
          value: bytes,
          unit: 'bytes',
          threshold: ctx.thresholds['heavy-resource'],
          page: routes().routeAt(entry.startTime),
          resourceURL: url,
          element: img ? elementRef(img) : undefined,
          details: {
            type,
            transferSize: entry.transferSize,
            decodedSize: entry.decodedBodySize,
            loadMs: Math.round(entry.responseEnd - entry.startTime),
          },
        },
        img ? { elements: [new WeakRef(img)] } : undefined,
      )
    }

    if (entry.renderBlockingStatus === 'blocking') {
      ctx.store.report({
        fingerprint: `render-blocking|${url}`,
        kind: 'render-blocking',
        title: `Render-blocking ${type ?? 'resource'}: ${url.split('/').pop() || url}`,
        value: Math.round(entry.responseEnd - entry.startTime),
        unit: 'ms',
        threshold: ctx.thresholds['render-blocking'],
        page: routes().routeAt(entry.startTime),
        resourceURL: url,
        details: { type: type ?? entry.initiatorType, bytes },
      })
    }

    if (type === 'image') queueScan()
  }

  function queueScan() {
    if (scanQueued) return
    scanQueued = true
    idle(() => {
      scanQueued = false
      scanImages()
    })
  }

  // An image element keeps the route it was first seen on. Frameworks keep the
  // old page on screen while rendering the next, so a scan mid-navigation must
  // not re-report the previous page's images on the new route.
  const seenOn = new WeakMap<HTMLImageElement, string>()

  function scanImages() {
    const dpr = devicePixelRatio || 1
    const route = routes().current()
    for (const img of document.images) {
      if (!img.complete || !img.naturalWidth || isOwnNode(img)) continue
      if (!seenOn.has(img)) seenOn.set(img, route)
      if (seenOn.get(img) !== route) continue
      const shownW = img.clientWidth
      const shownH = img.clientHeight
      if (!shownW || !shownH) continue
      const ratio = (img.naturalWidth * img.naturalHeight) / (shownW * shownH * dpr * dpr)
      const bytes = sizes.get(img.currentSrc) ?? 0
      // Tiny files aren't worth resizing, whatever the ratio.
      if (bytes && bytes < 20_000) continue
      const url = cleanURL(img.currentSrc)
      ctx.store.report(
        {
          fingerprint: `oversized-image|${url}`,
          kind: 'oversized-image',
          title: `Image ${Math.round(ratio)}× larger than displayed`,
          value: Number(ratio.toFixed(1)),
          unit: 'ratio',
          threshold: ctx.thresholds['oversized-image'],
          page: route,
          resourceURL: url,
          element: elementRef(img),
          details: {
            naturalSize: `${img.naturalWidth}×${img.naturalHeight}`,
            displayedSize: `${shownW}×${shownH}`,
            devicePixelRatio: dpr,
            bytes,
            suggestedWidth: Math.ceil(shownW * dpr),
          },
        },
        { elements: [new WeakRef(img)] },
      )
    }
  }

  if (!supports('resource')) return () => {}
  const po = new PerformanceObserver((list) => {
    for (const e of list.getEntries() as ResourceEntry[]) onResource(e)
  })
  po.observe({ type: 'resource', buffered: true })
  addEventListener('load', queueScan, { once: true })
  const offRoute = routes().onChange((route, previous) => {
    if (route === previous) return
    setTimeout(queueScan, 800)
    setTimeout(queueScan, 2500)
  })
  addEventListener('resize', queueScan)

  return () => {
    po.disconnect()
    offRoute()
    removeEventListener('resize', queueScan)
  }
}
