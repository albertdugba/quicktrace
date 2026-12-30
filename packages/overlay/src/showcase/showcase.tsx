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
  selectedId?: string
  scope?: string
  tour?: string[]
}

interface ShowcaseProps {
  host: HTMLElement
  recording: ShowcaseRecording
  options: ShowcaseOptions
}

const SHOWCASE_CSS = `
:host { display: block; position: relative; inset: auto; width: 100%; height: 100%; z-index: auto; pointer-events: auto; }
.qt-showcase-root, .qt-showcase .qt-panel.qt-visit { height: 100%; max-height: none; }
.qt-showcase { position: relative; box-sizing: border-box; height: 100%; padding: var(--qt-perch-room, 58px) 0 var(--qt-shadow-room, 24px); }
.qt-showcase .qt-perch { left: 28px; bottom: calc(100% - var(--qt-perch-room, 58px) - 26px); cursor: default; }
.qt-showcase .qt-panel { animation: none; }
.qt-showcase .qt-vhead > :not(.qt-anchor:has(.path)):not(.qt-hvitals):not(.spacer) { display: none; }
`

const NO_OP = () => {}

const SCAN_MS = 1400

const TOUR_STOP_MS = 4500

const NO_TOUR: string[] = []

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

/** Renders the panel inline in `container` from a recording. */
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
