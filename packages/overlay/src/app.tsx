/** @jsxImportSource preact */
import type { Quicktrace } from '@quicktrace/core'
import { useCallback, useMemo, useState } from 'preact/hooks'
import { Dock } from './app/dock'
import { issueActions } from './app/issue-actions'
import { nearestCorner, sidesOf } from './app/layout'
import { byUrgency } from './app/mood'
import { PanelFrame } from './app/panel-frame'
import type { AppOptions } from './app/types'
import { useActivity } from './app/use-activity'
import { useDockDrag } from './app/use-dock-drag'
import { useFeed } from './app/use-feed'
import { useHighlightSync } from './app/use-highlight-sync'
import { useHostTheme } from './app/use-host-theme'
import { useHotkeys } from './app/use-hotkeys'
import { useLastVisit } from './app/use-last-visit'
import { useMascotState } from './app/use-mascot-state'
import { usePanelFlight } from './app/use-panel-flight'
import { useSelection } from './app/use-selection'
import { useSettings } from './app/use-settings'
import { useWarmFrame } from './app/use-warm-frame'
import { panelFrameURL } from './frame/frame-url'
import type { HighlightLayer } from './highlights'
import { Inspector } from './inspector'
import { resolveScope, type Scope } from './panel/types'
import { TipProvider } from './tooltip'

export type { AppOptions, Corner, HighlightMode } from './app/types'

interface AppProps {
  qt: Quicktrace
  layer: HighlightLayer
  options: AppOptions
}

export function App({ qt, layer, options }: AppProps) {
  const settings = useSettings(options)
  const selection = useSelection()
  const [isInspecting, setInspecting] = useState(false)
  const [scope, setScope] = useState<Scope>('current')
  const [theme, setTheme] = useHostTheme()
  const [frameURL] = useState(() =>
    options.isolatePanel === false ? null : panelFrameURL(location, globalThis.__QUICKTRACE_CONFIG__?.serverAddress),
  )

  const activity = useActivity(() => panel.isOpen || isInspecting)
  const panel = usePanelFlight(activity.wake)
  const frame = useWarmFrame(frameURL)
  const open = useCallback(() => frame.whenSettled(panel.show), [frame.whenSettled, panel.show])
  const toggle = () => (panel.isOpen && !panel.isClosing ? panel.hide() : open())
  const onReach = () => {
    activity.wake()
    frame.warm()
  }
  const feed = useFeed(qt, layer, { isLive: settings.isLive, onActivity: activity.wake })
  const lastVisit = useLastVisit(feed.routes)
  const isShowing = panel.isOpen && !panel.isClosing

  const toggleInspect = useCallback(() => setInspecting((isOn) => !isOn), [])
  const exitInspector = useCallback(() => setInspecting(false), [])
  const pickFromInspector = useCallback(
    (element: Element) => {
      selection.focusElement(element)
      panel.show()
    },
    [selection.focusElement, panel.show],
  )

  const dockDrag = useDockDrag({
    onTap: toggle,
    onDrop: (at) => settings.setCorner(nearestCorner(at)),
  })

  useHotkeys({ isOpen: panel.isOpen, isInspecting, show: open, hide: panel.hide, toggleInspect })

  const issues = useMemo(() => [...feed.issues].sort(byUrgency), [feed.issues])
  const selected = feed.issues.find((issue) => issue.id === selection.selectedId) ?? null
  const onThisPage = feed.issues.filter((issue) => issue.page === feed.currentRoute)

  const { mood, light } = useMascotState({
    issues: feed.issues,
    onThisPage,
    currentRoute: feed.currentRoute,
    isOpen: panel.isOpen,
    isInspecting,
    isScanning: feed.isScanning,
    isAsleep: activity.isAsleep,
  })

  useHighlightSync({ layer, isShowing, isInspecting, selected, focusedElement: selection.focusedElement })

  const actions = issueActions({ qt, layer, selected, onIgnored: () => selection.selectIssue(null) })

  return (
    <TipProvider>
      {(panel.isOpen || frame.isMounted) && (
        <PanelFrame
          size={settings.size}
          onSize={settings.setSize}
          perch={panel.perch}
          frameURL={frameURL}
          frame={frame}
          isOpen={panel.isOpen}
          mood={mood}
          light={light}
          panel={{
            ...actions,
            panelStyle: settings.panelStyle,
            onPanelStyle: settings.setPanelStyle,
            theme,
            onTheme: setTheme,
            corner: settings.corner,
            onCorner: settings.setCorner,
            live: settings.isLive,
            onLive: settings.setLive,
            timeline: feed.timeline,
            visitStart: feed.visitStart,
            issues,
            frames: feed.frames,
            routes: feed.routes,
            currentRoute: feed.currentRoute,
            vitals: feed.vitals,
            capabilities: feed.capabilities,
            fixChecks: feed.fixChecks,
            agentCall: feed.agentCall,
            lastVisit,
            scope,
            onScope: setScope,
            selected,
            onSelect: (issue) => selection.selectIssue(issue?.id ?? null),
            focusedElement: selection.focusedElement,
            onFocusElement: selection.focusElement,
            onFocusClear: selection.clearFocus,
            closing: panel.isClosing,
            onClose: panel.hide,
            inspecting: isInspecting,
            onInspect: toggleInspect,
          }}
        />
      )}

      {isInspecting && <Inspector qt={qt} layer={layer} onPick={pickFromInspector} onExit={exitInspector} />}

      <Dock
        sides={sidesOf(settings.corner)}
        drag={dockDrag.drag}
        dockRef={panel.dock}
        dragHandlers={dockDrag.handlers}
        issues={onThisPage}
        routeLabel={resolveScope('current', feed.currentRoute)}
        toast={feed.toast}
        mood={mood}
        light={light}
        isOpen={panel.isOpen}
        isClosing={panel.isClosing}
        isInspecting={isInspecting}
        onToggle={toggle}
        onInspect={toggleInspect}
        onWake={onReach}
      />
    </TipProvider>
  )
}
