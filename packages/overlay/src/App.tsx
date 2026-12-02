/** @jsxImportSource preact */
import type { Quicktrace } from '@quicktrace/core'
import { useCallback, useEffect, useMemo, useState } from 'preact/hooks'
import { Dock } from './app/dock'
import { nearestCorner, PERCH_SIZE, panelStyle, sidesOf } from './app/layout'
import { byUrgency, lightOf, moodOf } from './app/mood'
import { load, save } from './app/persist'
import type { AppOptions, Corner } from './app/types'
import { useActivity } from './app/use-activity'
import { useCelebration } from './app/use-celebration'
import { useDockDrag } from './app/use-dock-drag'
import { useFeed } from './app/use-feed'
import { useHotkeys } from './app/use-hotkeys'
import { usePanelFlight } from './app/use-panel-flight'
import type { HighlightLayer } from './highlights'
import { Inspector } from './inspector'
import { Mascot } from './mascot'
import { Panel } from './panel/panel'
import { resolveScope, type Scope } from './panel/types'
import { type PanelSize, Resizers } from './resize'
import { TipProvider } from './tooltip'

export type { AppOptions, Corner, HighlightMode } from './app/types'

interface Props {
  qt: Quicktrace
  layer: HighlightLayer
  options: AppOptions
}

export function App({ qt, layer, options }: Props) {
  const persisted = useMemo(load, [])
  const [isLive, setLive] = useState(persisted.live ?? options.highlights === 'live')
  const [isInspecting, setInspecting] = useState(false)
  const [size, setSize] = useState<PanelSize>(persisted.size ?? {})
  const [corner, setCorner] = useState<Corner>(persisted.corner ?? options.position ?? 'bottom-left')
  const [scope, setScope] = useState<Scope>('current')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusEl, setFocusEl] = useState<Element | null>(null)
  const [seenUntil, setSeenUntil] = useState(0)

  const activity = useActivity(() => panel.isOpen || isInspecting)
  const panel = usePanelFlight(activity.wake)
  const feed = useFeed(qt, layer, { isLive, onActivity: activity.wake })
  const toggleInspect = useCallback(() => setInspecting((on) => !on), [])
  const isShowing = panel.isOpen && !panel.isClosing

  const moveTo = (next: Corner) => {
    setCorner(next)
    save({ corner: next })
  }
  const dockDrag = useDockDrag({ onTap: panel.toggle, onDrop: (at) => moveTo(nearestCorner(at)) })
  useHotkeys({ isOpen: panel.isOpen, isInspecting, show: panel.show, hide: panel.hide, toggleInspect })

  const issues = useMemo(() => [...feed.issues].sort(byUrgency), [feed.issues])
  const selected = feed.issues.find((issue) => issue.id === selectedId) ?? null
  const onThisPage = feed.issues.filter((issue) => issue.page === feed.currentRoute)
  const isCelebrating = useCelebration(feed.currentRoute, onThisPage.length)
  const mood = moodOf({
    isInspecting,
    isCelebrating,
    isScanning: feed.isScanning,
    isAsleep: activity.isAsleep,
    unseen: onThisPage.filter((issue) => issue.lastSeen > seenUntil),
  })
  const light = lightOf(onThisPage)

  useEffect(() => {
    if (panel.isOpen) setSeenUntil(Date.now())
  }, [panel.isOpen, feed.issues])

  useEffect(() => {
    if (!isInspecting) layer.focus(isShowing ? selected : null)
  }, [layer, isShowing, selected, isInspecting])

  useEffect(
    () => layer.pin(isShowing && focusEl && !selectedId ? focusEl : null),
    [layer, isShowing, focusEl, selectedId],
  )

  const focusElement = (el: Element) => {
    setSelectedId(null)
    setFocusEl(el)
  }
  const pickFromInspector = useCallback(
    (el: Element) => {
      setSelectedId(null)
      setFocusEl(el)
      panel.show()
    },
    [panel.show],
  )
  const exitInspector = useCallback(() => setInspecting(false), [])
  const sides = sidesOf(corner)

  return (
    <TipProvider>
      {panel.isOpen && (
        <div class={`qt-panel-wrap ${sides.h} ${sides.v}`} style={panelStyle(sides, size)}>
          <Resizers
            corner={corner}
            size={size}
            onSize={(next, isDone) => {
              setSize(next)
              if (isDone) save({ size: next })
            }}
          />
          <button
            type="button"
            class="qt-perch"
            ref={panel.perch}
            onClick={panel.hide}
            title="Close (Esc)"
            aria-label="Close Quicktrace"
          >
            <Mascot mood={mood} light={light} size={PERCH_SIZE} />
          </button>
          <Panel
            issues={issues}
            routes={feed.routes}
            currentRoute={feed.currentRoute}
            scope={scope}
            vitals={feed.vitals}
            capabilities={feed.capabilities}
            selected={selected}
            closing={panel.isClosing}
            onScope={setScope}
            corner={corner}
            live={isLive}
            onCorner={moveTo}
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
            onClose={panel.hide}
            inspecting={isInspecting}
            onInspect={toggleInspect}
            focusEl={focusEl}
            onFocusClear={() => setFocusEl(null)}
            onFocusElement={focusElement}
            watchElement={qt.watchElement}
          />
        </div>
      )}

      {isInspecting && <Inspector qt={qt} layer={layer} onPick={pickFromInspector} onExit={exitInspector} />}

      <Dock
        sides={sides}
        drag={dockDrag.drag}
        dockRef={panel.dock}
        dragHandlers={dockDrag.handlers}
        issues={onThisPage}
        routeLabel={resolveScope('current', feed.currentRoute)}
        toast={feed.toast}
        mood={mood}
        light={light}
        isOpen={panel.isOpen}
        isInspecting={isInspecting}
        onToggle={panel.toggle}
        onInspect={toggleInspect}
        onWake={activity.wake}
      />
    </TipProvider>
  )
}
