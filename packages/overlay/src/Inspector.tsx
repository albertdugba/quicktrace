/** @jsxImportSource preact */
import {
  HOST_TAG,
  componentOf,
  formatValue,
  sourceOf,
  type Issue,
  type Quicktrace,
} from '@quicktrace/core'
import { useEffect, useRef, useState } from 'preact/hooks'
import { openInEditor, shortFile } from './actions'
import type { HighlightLayer } from './highlights'
import { Icon } from './icons'

interface Hover {
  el: Element
  rect: DOMRect
  issues: Issue[]
}

const severityRank = (i: Issue) => (i.severity === 'poor' ? 0 : 1)

/** Issues whose element is the hovered element or sits inside it. */
function issuesFor(qt: Quicktrace, el: Element): Issue[] {
  return qt.store
    .list()
    .filter((issue) => qt.store.elementsFor(issue.id).some((x) => x === el || el.contains(x)))
    .sort((a, b) => severityRank(a) - severityRank(b) || b.value - a.value)
}

function pick(x: number, y: number): Element | null {
  const top = document.elementFromPoint(x, y)
  if (!top || top.tagName.toLowerCase() === HOST_TAG) return null
  if (top === document.documentElement || top === document.body) return null
  return top
}

/**
 * Cursor mode: hover any element to see which component and file rendered it
 * and what issues it has. Click selects it and measures it live in the panel;
 * ⌘/Ctrl-click opens its source in the editor instead.
 */
export function Inspector({
  qt,
  layer,
  onPick,
  onExit,
}: {
  qt: Quicktrace
  layer: HighlightLayer
  onPick: (el: Element) => void
  onExit: () => void
}) {
  const [hover, setHover] = useState<Hover | null>(null)
  const hoverRef = useRef<Hover | null>(null)
  hoverRef.current = hover

  useEffect(() => {
    const cursor = document.createElement('style')
    cursor.textContent = '*, *::before, *::after { cursor: crosshair !important; }'
    document.head.appendChild(cursor)
    layer.setInspecting(true)

    let raf = 0
    let last: Element | null = null
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = pick(e.clientX, e.clientY)
        if (el === last) return
        last = el
        layer.setHovered(el)
        setHover(el ? { el, rect: el.getBoundingClientRect(), issues: issuesFor(qt, el) } : null)
      })
    }
    const onScroll = () => {
      const h = hoverRef.current
      if (h) setHover({ ...h, rect: h.el.getBoundingClientRect() })
    }
    const isOurs = (e: Event) => e.composedPath().some((n) => (n as Element).tagName?.toLowerCase() === HOST_TAG)
    // Swallow the page's own reactions to presses while inspecting.
    const block = (e: Event) => {
      if (isOurs(e)) return
      e.preventDefault()
      e.stopPropagation()
    }
    const onClick = (e: MouseEvent) => {
      if (isOurs(e)) return
      block(e)
      const el = pick(e.clientX, e.clientY)
      if (!el) return
      const source = sourceOf(el)
      if ((e.metaKey || e.ctrlKey) && source) void openInEditor(source)
      else onPick(el)
      onExit()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onExit()
      }
    }

    const opts = { capture: true }
    addEventListener('pointermove', onMove, opts)
    addEventListener('scroll', onScroll, { capture: true, passive: true })
    addEventListener('pointerdown', block, opts)
    addEventListener('mousedown', block, opts)
    addEventListener('pointerup', block, opts)
    addEventListener('mouseup', block, opts)
    addEventListener('click', onClick, opts)
    addEventListener('keydown', onKey, opts)
    return () => {
      cancelAnimationFrame(raf)
      cursor.remove()
      layer.setHovered(null)
      layer.setInspecting(false)
      removeEventListener('pointermove', onMove, opts)
      removeEventListener('scroll', onScroll, opts)
      removeEventListener('pointerdown', block, opts)
      removeEventListener('mousedown', block, opts)
      removeEventListener('pointerup', block, opts)
      removeEventListener('mouseup', block, opts)
      removeEventListener('click', onClick, opts)
      removeEventListener('keydown', onKey, opts)
    }
  }, [qt, layer, onPick, onExit])

  return (
    <>
      <div class="qt-inspect-banner surface">
        <span class="live" />
        Inspecting. Hover any element
        <span class="qt-vsep" />
        <kbd>Esc</kbd>
        <button class="btn-icon" onClick={onExit} aria-label="Exit inspect mode">
          <Icon.close />
        </button>
      </div>
      {hover && <InspectCard hover={hover} />}
    </>
  )
}

function InspectCard({ hover }: { hover: Hover }) {
  const { el, rect, issues } = hover
  const component = componentOf(el)
  const source = sourceOf(el)
  const tag = el.tagName.toLowerCase()
  const id = el.id ? `#${el.id}` : ''

  const width = 320
  const below = rect.bottom + 150 < innerHeight
  const style = {
    left: `${Math.max(8, Math.min(rect.left, innerWidth - width - 8))}px`,
    top: below ? `${rect.bottom + 8}px` : `${Math.max(8, rect.top - 8)}px`,
    transform: below ? undefined : 'translateY(-100%)',
  }

  return (
    <div class="qt-inspect-card surface" style={style} key={tag + id + rect.left + rect.top}>
      <div class="qt-ic-top">
        {component ? <span class="qt-ic-comp mono">&lt;{component}&gt;</span> : null}
        <span class="qt-ic-tag mono">
          {tag}
          {id}
        </span>
        <span class="qt-ic-size mono num">
          {Math.round(rect.width)}×{Math.round(rect.height)}
        </span>
      </div>
      {source ? (
        <div class="qt-ic-file mono">
          {shortFile(source.file)}:{source.line}
        </div>
      ) : (
        <div class="qt-ic-file">No source info (build plugin not active)</div>
      )}
      <div class="qt-ic-issues">
        {issues.length ? (
          issues.slice(0, 4).map((issue) => (
            <div class="qt-ic-issue">
              <span class={`dot ${issue.severity}`} />
              <span class="t">{issue.title}</span>
              <span class="v num">
                {formatValue(issue.value, issue.unit)}
              </span>
            </div>
          ))
        ) : (
          <div class="qt-ic-ok">
            <Icon.check2 /> No issues recorded here
          </div>
        )}
      </div>
      <div class="qt-ic-hint">
        <span>
          <kbd>Click</kbd> measure this element
        </span>
        {source && (
          <span>
            <kbd>⌘ Click</kbd> open in editor
          </span>
        )}
      </div>
    </div>
  )
}
