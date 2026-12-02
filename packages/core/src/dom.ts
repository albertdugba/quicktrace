import type { ElementRef, Rect, SourceLocation } from '@quicktrace/protocol'

/** Tag name of the overlay host element. Collectors ignore anything inside it. */
export const HOST_TAG = 'quicktrace-root'

/** Attribute the build plugin adds to elements: `data-qt-src="src/App.tsx:12:5"`. */
export const SOURCE_ATTR = 'data-qt-src'
/** Attribute naming the component that rendered the element: `data-qt-comp="SettingsForm"`. */
export const COMPONENT_ATTR = 'data-qt-comp'

export function isOwnNode(node: Node | null | undefined): boolean {
  if (!node) return false
  const el = node instanceof Element ? node : node.parentElement
  if (!el) return false
  if (el.closest(HOST_TAG)) return true
  // Inside the overlay's shadow root, closest() can't see the host.
  const root = el.getRootNode()
  return root instanceof ShadowRoot && root.host.tagName.toLowerCase() === HOST_TAG
}

export function parseSource(value: string | null | undefined): SourceLocation | undefined {
  if (!value) return undefined
  const match = /^(.*):(\d+):(\d+)$/.exec(value)
  if (!match) return undefined
  return { file: match[1]!, line: Number(match[2]), column: Number(match[3]) }
}

export function sourceOf(el: Element): SourceLocation | undefined {
  return parseSource(el.closest(`[${SOURCE_ATTR}]`)?.getAttribute(SOURCE_ATTR))
}

export function componentOf(el: Element): string | undefined {
  return el.closest(`[${COMPONENT_ATTR}]`)?.getAttribute(COMPONENT_ATTR) ?? hostComponentOf(el)
}

/**
 * Without build annotations, the nearest custom-element host names the
 * component: Angular's `<app-order-list>`, a Lit or Stencil `<x-date-picker>`.
 * The prefix (`app-`, `x-`) is dropped: `<app-order-list>` → `OrderList`.
 */
export function hostComponentOf(el: Element): string | undefined {
  for (let ancestor: Element | null = el; ancestor; ancestor = ancestor.parentElement) {
    const tag = ancestor.tagName.toLowerCase()
    if (!tag.includes('-') || tag === HOST_TAG) continue
    const parts = tag.split('-')
    return (parts.length > 1 ? parts.slice(1) : parts).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('')
  }
  return undefined
}

function cssEscape(value: string): string {
  return typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value.replace(/[^\w-]/g, '\\$&')
}

/** Builds a short, reasonably unique selector without reading layout. */
export function selectorFor(el: Element): string {
  const parts: string[] = []
  let node: Element | null = el
  while (node && node !== document.documentElement && parts.length < 4) {
    if (node.id) {
      parts.unshift(`#${cssEscape(node.id)}`)
      break
    }
    let part = node.tagName.toLowerCase()
    const classes = [...node.classList].filter((c) => !c.startsWith('qt-')).slice(0, 2)
    if (classes.length) part += classes.map((c) => `.${cssEscape(c)}`).join('')
    const parent: Element | null = node.parentElement
    if (parent) {
      const siblings = [...parent.children].filter((s) => s.tagName === node!.tagName)
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`
    }
    parts.unshift(part)
    node = parent
  }
  return parts.join(' > ')
}

const TEXT_TAGS = new Set([
  'button',
  'a',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'span',
  'label',
  'li',
  'summary',
  'option',
  'td',
  'th',
])

export function labelFor(el: Element): string {
  const tag = el.tagName.toLowerCase()
  const comp = componentOf(el)
  if (!TEXT_TAGS.has(tag) && tag !== 'img') {
    // Containers: their text is everything inside, which makes a useless label.
    const cls = [...el.classList].filter((c) => !c.startsWith('qt-'))[0]
    const name = el.id ? `${tag}#${el.id}` : cls ? `${tag}.${cls}` : tag
    return comp && el.getAttribute(COMPONENT_ATTR) === comp ? `<${comp}> ${name}` : name
  }
  const aria = el.getAttribute('aria-label')
  const text = (aria ?? el.textContent ?? '').trim().replace(/\s+/g, ' ')
  if (tag === 'img') {
    const alt = el.getAttribute('alt')
    return alt ? `img "${alt.slice(0, 40)}"` : 'img'
  }
  return text ? `${tag} "${text.slice(0, 40)}${text.length > 40 ? '…' : ''}"` : tag
}

export function elementRef(el: Element): ElementRef {
  return {
    selector: selectorFor(el),
    tagName: el.tagName.toLowerCase(),
    label: labelFor(el),
    component: componentOf(el),
    source: sourceOf(el),
  }
}

export function toRect(r: DOMRectReadOnly): Rect {
  return { x: r.x, y: r.y, width: r.width, height: r.height }
}

/** Strips Vite's cache-busting query and the origin, leaving a readable path. */
export function cleanURL(url: string): string {
  try {
    const u = new URL(url, location.href)
    u.searchParams.delete('t')
    u.searchParams.delete('v')
    const path = u.pathname + (u.search === '?' ? '' : u.search)
    return u.origin === location.origin ? path : u.href
  } catch {
    return url
  }
}
