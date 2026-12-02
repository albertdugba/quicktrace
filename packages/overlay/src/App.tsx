/** @jsxImportSource preact */
import type { Issue, Quicktrace, RouteStats, VitalsSnapshot } from '@quicktrace/core'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { HighlightLayer } from './highlights'
import { Icon } from './icons'
import { Inspector } from './Inspector'
import { Mascot, type Light, type Mood } from './Mascot'
import { Panel, resolveScope, type Scope } from './Panel'
import { Resizers, type PanelSize } from './Resize'
import { TipProvider } from './Tooltip'
import type { Theme } from './theme'

export type Corner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'
export type HighlightMode = 'inspect' | 'live'

export interface AppOptions {
  position?: Corner
  highlights?: HighlightMode
  /** Follows the OS by default. */
  theme?: Theme
}

const DOCK_SIZE = 64
const PERCH_SIZE = 84
const GAP = 16
const STORAGE_KEY = 'quicktrace:ui'

interface Persisted {
  corner?: Corner
  live?: boolean
  size?: PanelSize
}

function load(): Persisted {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Persisted
  } catch {
    return {}
  }
}

function save(value: Persisted) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...load(), ...value }))
  } catch {
    // Storage blocked: the UI still works, it just won't remember.
  }
}

function nearestCorner(x: number, y: number): Corner {
  const v = y + DOCK_SIZE / 2 < innerHeight / 2 ? 'top' : 'bottom'
  const h = x + DOCK_SIZE / 2 < innerWidth / 2 ? 'left' : 'right'
  return `${v}-${h}`
}

const order = (i: Issue) => (i.severity === 'poor' ? 0 : 1)
const SLEEP_AFTER_MS = 60_000
const CELEBRATE_MS = 2600
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'

/** The mascot's move between the dock and the panel's top edge: a short, smooth arc. */
const FLY_IN_MS = 320
const FLY_BACK_MS = 220

function fly(el: HTMLElement, from: DOMRect, to: DOMRect, back: boolean) {
  // Hover lean and idle drift would add to the flight's transform and wobble it.
  el.classList.add('flying')
  const dx = from.left - to.left
  const dy = from.top - to.top
  const s = from.width / to.width
  const away = `translate(${dx}px, ${dy}px) scale(${s})`
  const mid = `translate(${dx * 0.5}px, ${dy * 0.5 - 18}px) scale(${(1 + s) / 2})`
  const frames = back
    ? [{ transform: 'none' }, { transform: mid, offset: 0.5 }, { transform: away }]
    : [{ transform: away }, { transform: mid, offset: 0.5 }, { transform: 'none' }]
  const anim = el.animate(frames, { duration: back ? FLY_BACK_MS : FLY_IN_MS, easing: EASE_OUT, fill: back ? 'forwards' : 'none' })
  if (!back) anim.finished.then(() => el.classList.remove('flying'), () => el.classList.remove('flying'))
  return anim
}

export function App({ qt, layer, options }: { qt: Quicktrace; layer: HighlightLayer; options: AppOptions }) {
  const persisted = useMemo(load, [])
  const [issues, setIssues] = useState<Issue[]>(() => qt.store.list())
  const [vitals, setVitals] = useState<VitalsSnapshot>(() => qt.vitals())
  const [routes, setRoutes] = useState<RouteStats[]>(() => qt.routes.list())
  const [capabilities, setCapabilities] = useState(() => qt.capabilities())
  useEffect(() => qt.onCapabilities(setCapabilities), [qt])
  const [currentRoute, setCurrentRoute] = useState(() => qt.routes.current())
  const [toast, setToast] = useState<{ route: string; key: number } | null>(null)
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [scope, setScope] = useState<Scope>('current')
  const [live, setLive] = useState(persisted.live ?? options.highlights === 'live')
  const [inspecting, setInspecting] = useState(false)
  const [size, setSize] = useState<PanelSize>(persisted.size ?? {})
  const [corner, setCorner] = useState<Corner>(persisted.corner ?? options.position ?? 'bottom-left')
  const [ackAt, setAckAt] = useState(0)
  const [scanning, setScanning] = useState(false)
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [asleep, setAsleep] = useState(false)
  const lastActivity = useRef(Date.now())
  const wake = useCallback(() => {
    lastActivity.current = Date.now()
    setAsleep(false)
  }, [])
  const liveRef = useRef(live)
  liveRef.current = live
  const dockMascot = useRef<HTMLButtonElement>(null)
  const perch = useRef<HTMLDivElement>(null)
  const flightFrom = useRef<DOMRect | null>(null)

  // Store → UI. Flash new problems in live mode and let the mascot react.
  useEffect(() => {
    let scanTimer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = qt.store.subscribe((event) => {
      setIssues(qt.store.list())
      lastActivity.current = Date.now()
      setAsleep(false)
      if (event.type === 'added' || event.type === 'updated') {
        if (liveRef.current) layer.flash(event.issue)
        setScanning(true)
        clearTimeout(scanTimer)
        scanTimer = setTimeout(() => setScanning(false), 1400)
      }
    })
    const offVitals = qt.onVitals(setVitals)
    const offRoutes = qt.routes.onChange((route, previous) => {
      setRoutes(qt.routes.list())
      setCurrentRoute(route)
      lastActivity.current = Date.now()
      setAsleep(false)
      if (previous && route !== previous) {
        setToast({ route, key: Date.now() })
        setScanning(true)
        clearTimeout(scanTimer)
        scanTimer = setTimeout(() => setScanning(false), 1400)
      }
    })
    return () => {
      unsubscribe()
      offVitals()
      offRoutes()
      clearTimeout(scanTimer)
    }
  }, [qt, layer])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2800)
    return () => clearTimeout(t)
  }, [toast])

  const show = useCallback(() => {
    lastActivity.current = Date.now()
    setAsleep(false)
    flightFrom.current = dockMascot.current?.getBoundingClientRect() ?? null
    setClosing(false)
    setOpen(true)
  }, [])

  const hide = useCallback(() => {
    const el = perch.current
    const to = dockMascot.current?.getBoundingClientRect()
    const flight = el && to ? fly(el, to, el.getBoundingClientRect(), true) : null
    setClosing(true)
    // Swap back to the docked mascot only once the flight has landed on it.
    let done = false
    const finish = () => {
      if (done) return
      done = true
      setOpen(false)
      setClosing(false)
    }
    if (flight) flight.finished.then(finish, finish)
    setTimeout(finish, flight ? FLY_BACK_MS * 12 : 0)
  }, [])
  const toggle = () => (open && !closing ? hide() : show())

  // Fly the mascot from the dock onto the panel as it unfurls.
  useLayoutEffect(() => {
    const el = perch.current
    const from = flightFrom.current
    if (!open || !el || !from) return
    flightFrom.current = null
    fly(el, from, el.getBoundingClientRect(), false)
  }, [open])

  useEffect(() => {
    if (open) setAckAt(Date.now())
  }, [open, issues])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || !e.shiftKey) {
        if (e.key === 'Escape' && open && !inspecting) hide()
        return
      }
      if (e.code === 'KeyQ') open ? hide() : show()
      if (e.code === 'KeyC') setInspecting((v) => !v)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open, inspecting, hide, show])

  const sorted = useMemo(() => [...issues].sort((a, b) => order(a) - order(b) || b.lastSeen - a.lastSeen), [issues])
  const selected = selectedId ? (issues.find((i) => i.id === selectedId) ?? null) : null

  useEffect(() => {
    if (!inspecting) layer.focus(open && !closing ? selected : null)
  }, [layer, open, closing, selected, inspecting])

  // The element picked in inspect mode, measured live in the panel.
  const [focusEl, setFocusEl] = useState<Element | null>(null)
  const pickFromInspector = useCallback(
    (el: Element) => {
      setSelectedId(null)
      setFocusEl(el)
      show()
    },
    [show],
  )
  useEffect(() => layer.pin(open && !closing && focusEl && !selectedId ? focusEl : null), [layer, open, closing, focusEl, selectedId])
  const exitInspector = useCallback(() => setInspecting(false), [])

  // The dock reflects the page you're on.
  const here = issues.filter((i) => i.page === currentRoute)
  const herePoor = here.filter((i) => i.severity === 'poor').length
  const unseen = here.filter((i) => i.lastSeen > ackAt)
  const light: Light = herePoor ? 'poor' : here.length ? 'warn' : 'good'
  const mood: Mood = inspecting
    ? 'inspecting'
    : celebrating
      ? 'celebrating'
      : unseen.some((i) => i.severity === 'poor')
        ? 'severe'
        : scanning
          ? 'scanning'
          : unseen.length
            ? 'alert'
            : asleep
              ? 'sleeping'
              : 'idle'

  // Celebrate when the page you're on goes from having issues to clean (fixed, ignored or cleared).
  const lastCount = useRef<{ route: string; count: number }>({ route: currentRoute, count: here.length })
  useEffect(() => {
    const prev = lastCount.current
    lastCount.current = { route: currentRoute, count: here.length }
    if (prev.route !== currentRoute || prev.count === 0 || here.length > 0) return
    setCelebrating(true)
    const t = setTimeout(() => setCelebrating(false), CELEBRATE_MS)
    return () => clearTimeout(t)
  }, [currentRoute, here.length])

  // Doze off when nothing has happened for a while and the page is clean.
  useEffect(() => {
    const t = setInterval(() => {
      if (!open && !inspecting && Date.now() - lastActivity.current > SLEEP_AFTER_MS) setAsleep(true)
    }, 5000)
    return () => clearInterval(t)
  }, [open, inspecting])

  // Drag the mascot to move the dock; release snaps to the nearest corner.
  const press = useRef<{ x: number; y: number; dx: number; dy: number; moved: boolean } | null>(null)
  const dragRef = useRef(drag)
  dragRef.current = drag
  function onPointerDown(e: PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    press.current = { x: e.clientX, y: e.clientY, dx: e.clientX - rect.left, dy: e.clientY - rect.top, moved: false }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: PointerEvent) {
    const p = press.current
    if (!p) return
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) return
    p.moved = true
    setDrag({ x: e.clientX - p.dx, y: e.clientY - p.dy })
  }
  function onPointerUp() {
    const p = press.current
    press.current = null
    if (!p) return
    const d = dragRef.current
    if (p.moved && d) {
      const next = nearestCorner(d.x, d.y)
      setCorner(next)
      save({ corner: next })
      setDrag(null)
    } else {
      toggle()
    }
  }

  const [v, h] = corner.split('-') as ['top' | 'bottom', 'left' | 'right']
  const dockStyle = drag ? { left: `${drag.x}px`, top: `${drag.y}px` } : { [v]: `${GAP}px`, [h]: `${GAP}px` }
  const wrapStyle = {
    [v]: `${v === 'top' ? GAP + 64 : GAP}px`,
    [h]: `${GAP}px`,
    '--origin': `${h} ${v}`,
    '--dy': v === 'bottom' ? '6px' : '-6px',
    ...(size.w ? { '--qt-w': `${size.w}px` } : {}),
    // A height the user chose replaces the default cap, but never the viewport.
    ...(size.h ? { '--qt-h': `${size.h}px`, '--qt-hmax': 'calc(100vh - 96px)' } : {}),
  }
  const routeLabel = resolveScope('current', currentRoute)

  return (
    <TipProvider>
      {open && (
        <div class={`qt-panel-wrap ${h} ${v}`} style={wrapStyle}>
          <Resizers
            corner={corner}
            size={size}
            onSize={(next, done) => {
              setSize(next)
              if (done) save({ size: next })
            }}
          />
          <div class="qt-perch" ref={perch} onClick={hide} title="Close (Esc)">
            <Mascot mood={mood} light={light} size={PERCH_SIZE} />
          </div>
          <Panel
            issues={sorted}
            routes={routes}
            currentRoute={currentRoute}
            scope={scope}
            vitals={vitals}
            capabilities={capabilities}
            selected={selected}
            closing={closing}
            onScope={setScope}
            corner={corner}
            live={live}
            onCorner={(c) => {
              setCorner(c)
              save({ corner: c })
            }}
            onLive={(on) => {
              setLive(on)
              save({ live: on })
            }}
            onSelect={(issue) => setSelectedId(issue?.id ?? null)}
            onHover={(issue) => !selected && layer.focus(issue)}
            onReveal={(issue) => {
              qt.store.elementsFor(issue.id)[0]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
              layer.focus(issue)
            }}
            onIgnore={(issue) => {
              qt.store.ignore(issue.id)
              setSelectedId(null)
            }}
            onClear={() => qt.store.clear()}
            onClose={hide}
            inspecting={inspecting}
            onInspect={() => setInspecting((x) => !x)}
            focusEl={focusEl}
            onFocusClear={() => setFocusEl(null)}
            onFocusElement={(el) => {
              setSelectedId(null)
              setFocusEl(el)
            }}
            watchElement={qt.watchElement}
          />
        </div>
      )}

      {inspecting && <Inspector qt={qt} layer={layer} onPick={pickFromInspector} onExit={exitInspector} />}

      <div class={`qt-dock ${h} ${v}${drag ? ' dragging' : ''}`} style={dockStyle} onPointerEnter={wake}>
        <button
          ref={dockMascot}
          class={`qt-mascot-btn${open ? ' away' : ''}`}
          aria-label={`Quicktrace: ${here.length} issue${here.length === 1 ? '' : 's'} on this page`}
          aria-expanded={open}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              toggle()
            }
          }}
        >
          <Mascot mood={mood} light={light} size={DOCK_SIZE} />
        </button>

        {!drag && !open && (
          <div class="qt-bubble">
            {toast && (
              <span class="qt-toast surface" key={toast.key}>
                Watching <b class="mono">{toast.route}</b>
              </span>
            )}
            <button class="qt-summary" onClick={toggle} data-tip="Open  ⌥⇧Q">
              {here.length === 0 ? (
                <span class="qt-count">
                  <span class="dot good" />
                  Clear
                </span>
              ) : (
                <>
                  {herePoor > 0 && (
                    <span class="qt-count num">
                      <span class="dot poor" />
                      {herePoor}
                    </span>
                  )}
                  {here.length - herePoor > 0 && (
                    <span class="qt-count num">
                      <span class="dot needs-improvement" />
                      {here.length - herePoor}
                    </span>
                  )}
                </>
              )}
              <span class="route mono">{routeLabel}</span>
            </button>
            <span class="qt-vsep" />
            <button
              class="btn-icon"
              aria-pressed={inspecting}
              aria-label="Inspect element"
              data-tip="Inspect  ⌥⇧C"
              onClick={() => setInspecting((x) => !x)}
            >
              <Icon.crosshair />
            </button>

          </div>
        )}
      </div>
    </TipProvider>
  )
}
