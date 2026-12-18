import type { ResourceEntry } from '../loaf'
import { supports } from '../loaf'
import { routes } from '../routes'
import { createImageScanner } from './assets/oversized-images'
import { bytesOf, reportHeavyResource, reportRenderBlocking } from './assets/resource-issues'
import { assetType } from './assets/resource-type'
import type { CollectorContext } from './context'

const OWN_URL = /(@quicktrace|quicktrace\/packages|node_modules\/quicktrace)/

// Images settle in two steps after a route change: the new page renders, then its images load.
const RESCAN_DELAYS_MS = [800, 2500]

function idle(callback: () => void) {
  if ('requestIdleCallback' in window) requestIdleCallback(callback, { timeout: 2000 })
  else setTimeout(callback, 200)
}

/** Heavy downloads, render-blocking resources and images far bigger than displayed. */
export function collectAssets(context: CollectorContext): () => void {
  const imageSizes = new Map<string, number>()
  const scanImages = createImageScanner(context, imageSizes, () => routes().current())
  let isScanQueued = false

  function queueScan() {
    if (isScanQueued) return
    isScanQueued = true
    idle(() => {
      isScanQueued = false
      scanImages()
    })
  }

  function onResource(entry: ResourceEntry) {
    if (OWN_URL.test(entry.name)) return

    const type = assetType(entry)

    if (type === 'image') imageSizes.set(entry.name, bytesOf(entry))

    reportHeavyResource(context, entry, type)
    reportRenderBlocking(context, entry, type)

    if (type === 'image') queueScan()
  }

  if (!supports('resource')) return () => {}

  const resourceObserver = new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as ResourceEntry[]) onResource(entry)
  })

  resourceObserver.observe({ type: 'resource', buffered: true })

  const offRoute = routes().onChange((route, previous) => {
    if (route === previous) return
    for (const delay of RESCAN_DELAYS_MS) setTimeout(queueScan, delay)
  })

  addEventListener('load', queueScan, { once: true })
  addEventListener('resize', queueScan)

  return () => {
    resourceObserver.disconnect()
    offRoute()
    removeEventListener('resize', queueScan)
  }
}
