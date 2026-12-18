import { cleanURL, elementRef } from '../../dom'
import type { ResourceEntry } from '../../loaf'
import { routes } from '../../routes'
import type { CollectorContext } from '../context'
import { type AssetType, isCode, isDevBundle } from './resource-type'

const lastSegment = (url: string) => url.split('/').pop() || url

const loadDuration = (entry: ResourceEntry) => Math.round(entry.responseEnd - entry.startTime)

/** The bytes a resource cost: compressed when known, else what was transferred or decoded. */
export const bytesOf = (entry: ResourceEntry) => entry.encodedBodySize || entry.transferSize || entry.decodedBodySize

function findImage(url: string): HTMLImageElement | undefined {
  return [...document.images].find((image) => image.currentSrc === url || image.src === url)
}

export function reportHeavyResource(context: CollectorContext, entry: ResourceEntry, type: AssetType | null) {
  const bytes = bytesOf(entry)
  if (!type || !bytes) return
  if (isCode(type) && isDevBundle(entry)) return

  const url = cleanURL(entry.name)
  const image = type === 'image' ? findImage(entry.name) : undefined

  context.store.report(
    {
      fingerprint: `heavy-resource|${url}`,
      kind: 'heavy-resource',
      title: `Heavy ${type}: ${lastSegment(url)}`,
      value: bytes,
      unit: 'bytes',
      threshold: context.thresholds['heavy-resource'],
      page: routes().routeAt(entry.startTime),
      resourceURL: url,
      element: image ? elementRef(image) : undefined,
      details: {
        type,
        transferSize: entry.transferSize,
        decodedSize: entry.decodedBodySize,
        loadMs: loadDuration(entry),
      },
    },
    image ? { elements: [new WeakRef(image)] } : undefined,
  )
}

export function reportRenderBlocking(context: CollectorContext, entry: ResourceEntry, type: AssetType | null) {
  if (entry.renderBlockingStatus !== 'blocking') return

  const url = cleanURL(entry.name)

  context.store.report({
    fingerprint: `render-blocking|${url}`,
    kind: 'render-blocking',
    title: `Render-blocking ${type ?? 'resource'}: ${lastSegment(url)}`,
    value: loadDuration(entry),
    unit: 'ms',
    threshold: context.thresholds['render-blocking'],
    page: routes().routeAt(entry.startTime),
    resourceURL: url,
    details: { type: type ?? entry.initiatorType, bytes: bytesOf(entry) },
  })
}
