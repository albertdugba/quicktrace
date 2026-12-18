/** One download worth drawing on the page-loading lane. */
export interface LoadSpan {
  url: string
  /** Last path segment, for labels: `blocking.css`. */
  name: string
  type: 'document' | 'stylesheet' | 'script' | 'image' | 'font' | 'other'
  start: number
  end: number
  bytes: number
  isRenderBlocking: boolean
}

/** The fields of a resource entry the lane needs; a navigation entry fits too. */
export interface ResourceLike {
  name: string
  initiatorType: string
  startTime: number
  responseEnd: number
  encodedBodySize?: number
  transferSize?: number
  renderBlockingStatus?: string
}

// Below this an image or font is not worth a mark of its own on the lane.
const NOTABLE_BYTES = 50_000
const MAX_LOADS = 40

/** What kind of download an entry is, by initiator and file extension. */
export function loadTypeOf(entry: ResourceLike): LoadSpan['type'] {
  if (entry.initiatorType === 'navigation') return 'document'

  const path = entry.name.split('?')[0]!.toLowerCase()
  if (entry.initiatorType === 'img' || /\.(png|jpe?g|gif|webp|avif|svg)$/.test(path)) return 'image'
  if (/\.(woff2?|ttf|otf)$/.test(path)) return 'font'
  if (entry.initiatorType === 'link' && /\.css$/.test(path)) return 'stylesheet'
  if (entry.initiatorType === 'css' || /\.css$/.test(path)) return 'stylesheet'
  if (entry.initiatorType === 'script' || /\.[mc]?[jt]sx?$/.test(path)) return 'script'

  return 'other'
}

/**
 * The downloads that shape a page load: the document, anything render-blocking,
 * and images or fonts big enough to matter. Dev servers fetch hundreds of small
 * modules; drawing them all would bury the few that count.
 */
export function toLoadSpan(entry: ResourceLike): LoadSpan | undefined {
  const type = loadTypeOf(entry)
  const bytes = entry.encodedBodySize || entry.transferSize || 0
  const isRenderBlocking = entry.renderBlockingStatus === 'blocking'
  const isNotable =
    type === 'document' || isRenderBlocking || ((type === 'image' || type === 'font') && bytes >= NOTABLE_BYTES)
  if (!isNotable) return undefined

  const path = entry.name.split('?')[0]!

  return {
    url: path,
    name: type === 'document' ? 'document' : (path.split('/').filter(Boolean).pop() ?? path),
    type,
    start: entry.startTime,
    end: entry.responseEnd,
    bytes,
    isRenderBlocking,
  }
}

/** Adds a span, keeping the list in start order and bounded. */
export function addLoad(loads: LoadSpan[], span: LoadSpan): LoadSpan[] {
  if (loads.some((load) => load.url === span.url && load.start === span.start)) return loads
  return [...loads, span].sort((left, right) => left.start - right.start).slice(0, MAX_LOADS)
}
