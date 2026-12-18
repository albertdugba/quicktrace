import { cleanURL, elementRef, isOwnNode } from '../../dom'
import type { CollectorContext } from '../context'

// Tiny files aren't worth resizing, whatever the ratio.
const MIN_WORTHWHILE_BYTES = 20_000

interface ShownImage {
  image: HTMLImageElement
  shownWidth: number
  shownHeight: number
  pixelRatio: number
  bytes: number
}

/** How many more pixels the file has than the screen shows. */
const pixelRatioOf = ({ image, shownWidth, shownHeight, pixelRatio }: ShownImage) =>
  (image.naturalWidth * image.naturalHeight) / (shownWidth * shownHeight * pixelRatio * pixelRatio)

function reportOversized(context: CollectorContext, shown: ShownImage, route: string) {
  const { image, shownWidth, shownHeight, pixelRatio, bytes } = shown
  const ratio = pixelRatioOf(shown)
  const url = cleanURL(image.currentSrc)

  context.store.report(
    {
      fingerprint: `oversized-image|${url}`,
      kind: 'oversized-image',
      title: `Image ${Math.round(ratio)}× larger than displayed`,
      value: Number(ratio.toFixed(1)),
      unit: 'ratio',
      threshold: context.thresholds['oversized-image'],
      page: route,
      resourceURL: url,
      element: elementRef(image),
      details: {
        naturalSize: `${image.naturalWidth}×${image.naturalHeight}`,
        displayedSize: `${shownWidth}×${shownHeight}`,
        devicePixelRatio: pixelRatio,
        bytes,
        suggestedWidth: Math.ceil(shownWidth * pixelRatio),
      },
    },
    { elements: [new WeakRef(image)] },
  )
}

const isLoadedAppImage = (image: HTMLImageElement) => image.complete && !!image.naturalWidth && !isOwnNode(image)

/** Scans the page's images and reports those downloaded far bigger than they're shown. */
export function createImageScanner(context: CollectorContext, sizes: Map<string, number>, currentRoute: () => string) {
  // An image element keeps the route it was first seen on. Frameworks keep the
  // old page on screen while rendering the next, so a scan mid-navigation must
  // not re-report the previous page's images on the new route.
  const seenOn = new WeakMap<HTMLImageElement, string>()

  const isOnRoute = (image: HTMLImageElement, route: string) => {
    if (!seenOn.has(image)) seenOn.set(image, route)
    return seenOn.get(image) === route
  }

  return function scanImages() {
    const pixelRatio = devicePixelRatio || 1
    const route = currentRoute()

    for (const image of document.images) {
      if (!isLoadedAppImage(image) || !isOnRoute(image, route)) continue

      const shownWidth = image.clientWidth
      const shownHeight = image.clientHeight
      if (!shownWidth || !shownHeight) continue

      const bytes = sizes.get(image.currentSrc) ?? 0
      if (bytes && bytes < MIN_WORTHWHILE_BYTES) continue

      reportOversized(context, { image, shownWidth, shownHeight, pixelRatio, bytes }, route)
    }
  }
}
