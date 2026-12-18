/** @jsxImportSource preact */
import { COMPONENT_ATTR } from '@quicktrace/core'

const MAX_DEPTH = 6

/** The element's parents, closest last, like React DevTools' owner path. */
export function ancestry(element: Element, depth = MAX_DEPTH): Element[] {
  const chain: Element[] = []
  for (
    let node: Element | null = element;
    node && node !== document.body && chain.length < depth;
    node = node.parentElement
  ) {
    chain.unshift(node)
  }
  return chain
}

/** `div.card`: tag plus first class, enough to recognise an element. */
export function shortLabel(node: Element): string {
  const firstClass = typeof node.className === 'string' ? node.className.trim().split(/\s+/)[0] : ''
  return node.tagName.toLowerCase() + (firstClass ? `.${firstClass}` : '')
}

/** The component an element is the first DOM node of, if any. */
export function componentRootOf(node: Element): string | undefined {
  const component = node.getAttribute(COMPONENT_ATTR) ?? undefined
  const parentComponent = node.parentElement?.getAttribute(COMPONENT_ATTR) ?? undefined
  return component && component !== parentComponent ? component : undefined
}

interface BreadcrumbProps {
  element: Element
  onPick: (element: Element) => void
}

/** A click widens the measurement to a parent; component roots are marked. */
export function Breadcrumb({ element, onPick }: BreadcrumbProps) {
  return (
    <nav class="qt-crumbs" aria-label="Select a parent element">
      {ancestry(element).map((node, index) => {
        const root = componentRootOf(node)
        return (
          <span key={shortLabel(node) + index}>
            {index > 0 && <span class="sep">›</span>}
            <button
              type="button"
              class={`crumb${node === element ? ' on' : ''}`}
              onClick={() => onPick(node)}
              disabled={node === element}
              title={root ? `Root of <${root}>` : undefined}
            >
              {root && <span class="comp">&lt;{root}&gt;</span>}
              <span class="mono">{shortLabel(node)}</span>
            </button>
          </span>
        )
      })}
    </nav>
  )
}
