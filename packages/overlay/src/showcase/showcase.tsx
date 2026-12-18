/** @jsxImportSource preact */

import type {
  Capabilities,
  ElementWatch,
  Issue,
  RouteStats,
  ThreadFrame,
  TimelineSnapshot,
  VitalsSnapshot,
} from '@quicktrace/core'
import { h, render } from 'preact'
import { useRef, useState } from 'preact/hooks'
import { readHostTheme, writeHostTheme } from '../app/host-theme'
import { PERCH_SIZE } from '../app/layout'
import { lightOf } from '../app/mood'
import type { Corner } from '../app/types'
import { usePulse } from '../app/use-pulse'
import { Mascot } from '../mascot'
import { SPLIT_AT } from '../panel/split'
import { CSS, type Theme } from '../theme'
import { TipProvider } from '../tooltip'
import { VisitPanel } from '../visit/visit-panel'
import { useTour } from './use-tour'

/** What the panel showed at one moment of a real visit, as plain data that can be saved to JSON. */
export interface ShowcaseRecording {
  issues: Issue[]
  frames: ThreadFrame[]
  routes: RouteStats[]
  currentRoute: string
  vitals: VitalsSnapshot
  capabilities: Capabilities
  timeline: TimelineSnapshot
  visitStart: number
}

export interface ShowcaseOptions {
  theme?: Theme
  /** The issue open when the panel first shows. */
  selectedId?: string
  /** 'current' follows the recorded page; 'all' shows every page. */
  scope?: string
  /** Issue ids to open one after another until the visitor takes over. Starts on the first. */
  tour?: string[]
}

interface ShowcaseProps {
  host: HTMLElement
  recording: ShowcaseRecording
  options: ShowcaseOptions
}

/*
 * The overlay's host covers the viewport in the top layer; here it sits in the page's flow and fills its container.
 * The Tracer perches on the panel's top edge as it does in the overlay, in the room the host leaves above the panel.
 * The showcase has no page to point at, so the controls that act on the page (select an element, clear, close, the
 * corner and style menu) are hidden; everything inside the panel still works. On a white page the vitals strip reads
 * as a grey band, so in light it takes the panel's own white.
 */
const SHOWCASE_CSS = `
:host { display: block; position: relative; inset: auto; width: 100%; height: 100%; z-index: auto; pointer-events: auto; }
.qt-showcase-root, .qt-showcase .qt-panel.qt-visit { height: 100%; max-height: none; }
.qt-showcase { position: relative; box-sizing: border-box; height: 100%; padding: var(--qt-perch-room, 58px) 0 var(--qt-shadow-room, 24px); }
.qt-showcase .qt-perch { left: 28px; bottom: calc(100% - var(--qt-perch-room, 58px) - 26px); cursor: default; }
.qt-showcase .qt-panel { animation: none; }
:host([data-theme="light"]) .qt-showcase .qt-vband { background: var(--bg); }
.qt-showcase .qt-vhead > :not(.qt-anchor:has(.path)):not(.spacer) { display: none; }
`

const NO_OP = () => {}

/** How long the Tracer looks around after you open an issue, as it does when it measures something new. */
const SCAN_MS = 1400

/** Long enough to read an issue's headline and glance at its story. */
const TOUR_STOP_MS = 4500

const NO_TOUR: string[] = []

/** Scrolls the list, not the page, so the issue the tour opened is in view. */
function revealSelectedRow(panel: HTMLElement | null) {
  const row = panel?.querySelector<HTMLElement>('[role="treeitem"][aria-selected="true"]')
  let list = row?.parentElement

  while (list && list.scrollHeight <= list.clientHeight) list = list.parentElement
  if (!row || !list) return

  const rowTop = row.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
  const isInView = rowTop >= list.scrollTop && rowTop + row.offsetHeight <= list.scrollTop + list.clientHeight

  if (!isInView) list.scrollTo({ top: rowTop - list.clientHeight / 3, behavior: 'smooth' })
}

function watchUnavailable(): ElementWatch {
  throw new Error('Quicktrace showcase: element inspection needs a live page')
}

function Showcase({ host, recording, options }: ShowcaseProps) {
  const [issues, setIssues] = useState(recording.issues)
  const [selectedId, setSelectedId] = useState<string | null>(options.selectedId ?? null)
  const [scope, setScope] = useState(options.scope ?? 'all')
  const [isLive, setLive] = useState(true)
  const [theme, setTheme] = useState(() => readHostTheme(host))
  const [corner, setCorner] = useState<Corner>('bottom-right')

  const [isScanning, scan] = usePulse(SCAN_MS)
  const panel = useRef<HTMLDivElement>(null)

  const selected = issues.find((issue) => issue.id === selectedId) ?? null

  const select = (issue: Issue | null) => {
    setSelectedId(issue?.id ?? null)
    if (issue) scan()
  }

  useTour({
    host,
    stops: options.tour ?? NO_TOUR,
    intervalMs: TOUR_STOP_MS,
    open(id) {
      select(issues.find((issue) => issue.id === id) ?? null)
      requestAnimationFrame(() => revealSelectedRow(panel.current))
    },
  })

  const ignore = (issue: Issue) => {
    setIssues((current) => current.filter((candidate) => candidate.id !== issue.id))
    select(null)
  }

  return (
    <TipProvider>
      <div class="qt-showcase" ref={panel}>
        <span class="qt-perch" aria-hidden="true">
          <Mascot mood={isScanning ? 'scanning' : 'idle'} light={lightOf(issues)} size={PERCH_SIZE} />
        </span>
        <VisitPanel
          {...recording}
          issues={issues}
          scope={scope}
          onScope={setScope}
          selected={selected}
          onSelect={select}
          onHover={NO_OP}
          onReveal={NO_OP}
          onIgnore={ignore}
          fixChecks={[]}
          onCheckFix={NO_OP}
          onDismissCheck={NO_OP}
          onClear={NO_OP}
          closing={false}
          onClose={NO_OP}
          corner={corner}
          onCorner={setCorner}
          live={isLive}
          onLive={setLive}
          inspecting={false}
          onInspect={NO_OP}
          focusedElement={null}
          onFocusClear={NO_OP}
          onFocusElement={NO_OP}
          watchElement={watchUnavailable}
          elementsFor={() => []}
          panelStyle="visit"
          onPanelStyle={NO_OP}
          theme={theme}
          onTheme={(next) => {
            setTheme(next)
            writeHostTheme(host, next)
          }}
        />
      </div>
    </TipProvider>
  )
}

/**
 * Renders the panel inline in `container` from a recording, for docs and the website: the Tracer perched on top, no
 * measuring, nothing on the page highlighted. Returns an unmount function.
 */
export function mountShowcase(
  container: HTMLElement,
  recording: ShowcaseRecording,
  options: ShowcaseOptions = {},
): () => void {
  const shadow = container.shadowRoot ?? container.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  const root = document.createElement('div')

  style.textContent = CSS + SHOWCASE_CSS
  root.className = 'qt-showcase-root'
  shadow.replaceChildren(style, root)
  writeHostTheme(container, options.theme ?? 'system')

  // A narrow panel shows one pane at a time: open on the list there, so the first thing seen is every issue, and
  // don't tour, which would keep swapping the list for one issue.
  const isWide = container.clientWidth >= SPLIT_AT
  const opening = isWide
    ? { ...options, selectedId: options.selectedId ?? options.tour?.[0] }
    : { ...options, selectedId: undefined, tour: undefined }

  render(h(Showcase, { host: container, recording, options: opening }), root)

  return () => {
    render(null, root)
    shadow.replaceChildren()
  }
}
