/** @jsxImportSource preact */

import { EXPLAIN } from '@quicktrace/core'
import { useEffect, useRef, useState } from 'preact/hooks'
import { ElementView } from './element-view'
import { IssueInspector } from './issue-inspector'
import { IssueList } from './issue-list'
import { StatusBar } from './status-bar'
import { Toolbar } from './toolbar'
import { shortTitle, treeName, whereOf } from './tree-model'
import { type PanelProps, resolveScope } from './types'

const SPLIT_AT = 560

const LIST_KEY = 'quicktrace:split'

/** Tracks the panel's own width: wide panels show list and inspector side by side. */
function useWidth(ref: { current: HTMLElement | null }): number {
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e!.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return w
}

/** Plain text, or /regex/ like React DevTools' search box. */
function matcher(query: string): (text: string) => boolean {
  const q = query.trim()
  if (!q) return () => true
  const re = /^\/(.+)\/([a-z]*)$/.exec(q)
  if (re) {
    try {
      const r = new RegExp(re[1]!, re[2]!.includes('i') ? re[2] : `${re[2]}i`)
      return (t) => r.test(t)
    } catch {
      /* fall through to text */
    }
  }
  const lower = q.toLowerCase()
  return (t) => t.toLowerCase().includes(lower)
}

export function Panel(props: PanelProps) {
  const { selected } = props
  const ref = useRef<HTMLElement>(null)
  const width = useWidth(ref)
  const wide = width >= SPLIT_AT
  const [query, setQuery] = useState('')
  const [listW, setListW] = useState(() => Number(localStorage.getItem(LIST_KEY)) || 0)
  const route = resolveScope(props.scope, props.currentRoute)

  const match = matcher(query)
  const scoped = (route === 'all' ? props.issues : props.issues.filter((i) => i.page === route)).filter((i) =>
    match(`${shortTitle(i)} ${treeName(i)} ${whereOf(i)} ${i.title} ${EXPLAIN[i.kind].label}`),
  )
  const list = Math.min(Math.max(listW || width * 0.42, 220), Math.max(220, width - 300))

  return (
    <section
      ref={ref}
      class={`qt-panel surface ${wide ? 'split' : 'stack'}${props.closing ? ' closing' : ''}`}
      role="dialog"
      aria-label="Quicktrace"
    >
      <Toolbar {...props} route={route} query={query} onQuery={setQuery} />
      <div class="qt-panes">
        {(wide || !(selected || props.focusEl)) && (
          <div class="qt-pane list" style={wide ? { width: `${list}px` } : undefined}>
            <IssueList {...props} issues={scoped} route={route} filtered={query.trim() !== ''} />
          </div>
        )}
        {wide && (
          <Divider
            onDrag={(dx, done) => {
              const next = Math.round(list + dx)
              setListW(next)
              if (done) localStorage.setItem(LIST_KEY, String(next))
            }}
          />
        )}
        {(wide || selected || props.focusEl) && (
          <div class="qt-pane inspector">
            {selected ? (
              <IssueInspector key={selected.id} {...props} issue={selected} back={!wide} />
            ) : props.focusEl ? (
              <ElementView {...props} el={props.focusEl} back={!wide} />
            ) : (
              <Nothing count={scoped.length} />
            )}
          </div>
        )}
      </div>
      <StatusBar route={route} routes={props.routes} vitals={props.vitals} caps={props.capabilities} />
    </section>
  )
}

/** The vertical splitter between list and inspector. */
function Divider({ onDrag }: { onDrag: (dx: number, done: boolean) => void }) {
  const start = useRef<number | null>(null)
  return (
    <div
      class="qt-divider"
      role="separator"
      aria-orientation="vertical"
      onPointerDown={(e) => {
        start.current = e.clientX
        try {
          ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
        } catch {
          /* synthetic pointer */
        }
      }}
      onPointerMove={(e) => {
        if (start.current === null) return
        onDrag(e.clientX - start.current, false)
        start.current = e.clientX
      }}
      onPointerUp={(e) => {
        if (start.current === null) return
        onDrag(e.clientX - start.current, true)
        start.current = null
      }}
    />
  )
}

/* ───────────────────────── Toolbar ───────────────────────── */

export function Nothing({ count }: { count: number }) {
  return <div class="qt-nothing">{count ? 'Select an issue to inspect it.' : 'Nothing to inspect yet.'}</div>
}

/* ───────────────────────── Status bar ───────────────────────── */
