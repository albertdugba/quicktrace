import type { ElementRef, Rect, SourceLocation } from '@quicktrace/protocol'

/** Tag name of the overlay host element. Collectors ignore anything inside it. */
export const HOST_TAG = 'quicktrace-root'

/** Attribute the build plugin adds to elements: `data-qt-src="src/App.tsx:12:5"`. */
export const SOURCE_ATTR = 'data-qt-src'
/** Attribute naming the component that rendered the element: `data-qt-comp="SettingsForm"`. */
export const COMPONENT_ATTR = 'data-qt-comp'

export function isOwnNode(node: Node | null | undefined): boolean {
  if (!node) return false

  const element = node instanceof Element ? node : node.parentElement
  if (!element) return false
  if (element.closest(HOST_TAG)) return true
  // Inside the overlay's shadow root, closest() can't see the host.
  const root = element.getRootNode()

  return root instanceof ShadowRoot && root.host.tagName.toLowerCase() === HOST_TAG
}

export function parseSource(value: string | null | undefined): SourceLocation | undefined {
  if (!value) return undefined

  const match = /^(.*):(\d+):(\d+)$/.exec(value)
  if (!match) return undefined

  return { file: match[1]!, line: Number(match[2]), column: Number(match[3]) }
}

export function sourceOf(element: Element): SourceLocation | undefined {
  return parseSource(element.closest(`[${SOURCE_ATTR}]`)?.getAttribute(SOURCE_ATTR))
}

export function componentOf(element: Element): string | undefined {
  return element.closest(`[${COMPONENT_ATTR}]`)?.getAttribute(COMPONENT_ATTR) ?? hostComponentOf(element)
}

/**
 * Without build annotations, the nearest custom-element host names the
 * component: Angular's `<app-order-list>`, a Lit or Stencil `<x-date-picker>`.
 * The prefix (`app-`, `x-`) is dropped: `<app-order-list>` → `OrderList`.
 */
export function hostComponentOf(element: Element): string | undefined {
  for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
    const tag = ancestor.tagName.toLowerCase()
    if (!tag.includes('-') || tag === HOST_TAG) continue
    const parts = tag.split('-')
    return (parts.length > 1 ? parts.slice(1) : parts)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('')
  }
  return undefined
}

function cssEscape(value: string): string {
  return typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value.replace(/[^\w-]/g, '\\$&')
}

/** Builds a short, reasonably unique selector without reading layout. */
export function selectorFor(element: Element): string {
  const parts: string[] = []
  let node: Element | null = element

  while (node && node !== document.documentElement && parts.length < 4) {
    if (node.id) {
      parts.unshift(`#${cssEscape(node.id)}`)
      break
    }
    let part = node.tagName.toLowerCase()
    const classes = [...node.classList].filter((className) => !className.startsWith('qt-')).slice(0, 2)
    if (classes.length) part += classes.map((className) => `.${cssEscape(className)}`).join('')
    const parent: Element | null = node.parentElement
    if (parent) {
      const siblings = [...parent.children].filter((sibling) => sibling.tagName === node!.tagName)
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

export function labelFor(element: Element): string {
  const tag = element.tagName.toLowerCase()
  const component = componentOf(element)
  const fieldName = FIELD_TAGS.has(tag) ? fieldNameOf(element) : undefined

  if (fieldName) return `${tag} "${fieldName.slice(0, 40)}"`
  if (!TEXT_TAGS.has(tag) && tag !== 'img') {
    // Containers: their text is everything inside, which makes a useless label.
    const cls = [...element.classList].filter((className) => !className.startsWith('qt-'))[0]
    const name = elementName(tag, element.id, cls)
    return component && element.getAttribute(COMPONENT_ATTR) === component ? `<${component}> ${name}` : name
  }
  const aria = element.getAttribute('aria-label')
  const text = (aria ?? element.textContent ?? '').trim().replace(/\s+/g, ' ')

  if (tag === 'img') {
    const alt = element.getAttribute('alt')
    return alt ? `img "${alt.slice(0, 40)}"` : 'img'
  }

  return text ? `${tag} "${text.slice(0, 40)}${text.length > 40 ? '…' : ''}"` : tag
}

const FIELD_TAGS = new Set(['input', 'textarea', 'select'])

// Fields have no text of their own; these are what a person would call them.
function fieldNameOf(element: Element): string | undefined {
  const name =
    element.getAttribute('aria-label') ?? element.getAttribute('placeholder') ?? element.getAttribute('name') ?? ''
  return name.trim() || undefined
}

function elementName(tag: string, id: string, className: string | undefined): string {
  if (id) return `${tag}#${id}`
  if (className) return `${tag}.${className}`
  return tag
}

export function elementRef(element: Element): ElementRef {
  return {
    selector: selectorFor(element),
    tagName: element.tagName.toLowerCase(),
    label: labelFor(element),
    component: componentOf(element),
    source: sourceOf(element),
  }
}

export function toRect(rect: DOMRectReadOnly): Rect {
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
}

/** Strips Vite's cache-busting query and the origin, leaving a readable path. */
export function cleanURL(url: string): string {
  try {
    const parsed = new URL(url, location.href)
    parsed.searchParams.delete('t')
    parsed.searchParams.delete('v')
    const path = parsed.pathname + (parsed.search === '?' ? '' : parsed.search)
    return parsed.origin === location.origin ? path : parsed.href
  } catch {
    return url
  }
}
