/** @jsxImportSource preact */
import type { ElementWatch, Issue } from '@quicktrace/core'
import { useEffect, useState } from 'preact/hooks'
import { Panel } from '../panel/panel'
import type { PanelProps, Scope } from '../panel/types'
import type { Theme } from '../theme'
import { TipProvider } from '../tooltip'
import { VisitPanel } from '../visit/visit-panel'
import { frameMessage, isPanelMessage, type PanelAction, type PanelState } from './protocol'

interface FrameAppProps {
  parentOrigin: string
  onTheme: (theme: Theme) => void
}

const send = (parentOrigin: string, action: PanelAction) =>
  parent.postMessage(frameMessage({ kind: 'action', action }), parentOrigin)

// Live page elements stay in the page; the framed panel never focuses one.
const noElementWatch = (): ElementWatch => {
  throw new Error('Element views are not available in the framed panel')
}

/**
 * The panel inside its frame. Selection and scope live here, so picking an
 * issue answers at once even while the page is busy; the page only hears
 * about it to move its highlights.
 */
export function FrameApp({ parentOrigin, onTheme }: FrameAppProps) {
  const [state, setState] = useState<PanelState | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [scope, setScope] = useState<Scope>('current')

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== parentOrigin || event.source !== parent) return
      if (!isPanelMessage(event.data) || event.data.kind !== 'state') return

      onTheme(event.data.state.theme)
      setState(event.data.state)
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && send(parentOrigin, { type: 'close' })

    addEventListener('message', onMessage)
    addEventListener('keydown', onKey)
    parent.postMessage(frameMessage({ kind: 'ready' }), parentOrigin)
    return () => {
      removeEventListener('message', onMessage)
      removeEventListener('keydown', onKey)
    }
  }, [parentOrigin])

  const hasState = state !== null
  useEffect(() => {
    if (hasState) parent.postMessage(frameMessage({ kind: 'drawn' }), parentOrigin)
  }, [hasState, parentOrigin])

  if (!state) return null

  const act = (action: PanelAction) => send(parentOrigin, action)
  const select = (issue: Issue | null) => {
    setSelectedId(issue?.id ?? null)
    act({ type: 'select', id: issue?.id ?? null })
  }
  const props: PanelProps = {
    ...state,
    closing: false,
    scope,
    onScope: setScope,
    selected: state.issues.find((issue) => issue.id === selectedId) ?? null,
    onSelect: select,
    onHover: (issue) => act({ type: 'hover', id: issue?.id ?? null }),
    onReveal: (issue) => act({ type: 'reveal', id: issue.id }),
    onIgnore(issue) {
      setSelectedId(null)
      act({ type: 'ignore', id: issue.id })
    },
    onCheckFix: (issue) => act({ type: 'check-fix', id: issue.id }),
    onDismissCheck: (id) => act({ type: 'dismiss-check', id }),
    onClear: () => act({ type: 'clear' }),
    onClose: () => act({ type: 'close' }),
    onCorner: (corner) => act({ type: 'corner', corner }),
    onLive: (live) => act({ type: 'live', live }),
    onInspect: () => act({ type: 'inspect' }),
    onPanelStyle: (style) => act({ type: 'panel-style', style }),
    onTheme: (theme) => act({ type: 'theme', theme }),
    focusedElement: null,
    onFocusClear: () => {},
    onFocusElement: () => {},
    watchElement: noElementWatch,
    elementsFor: () => [],
  }
  const Body = state.panelStyle === 'classic' ? Panel : VisitPanel

  return (
    <TipProvider>
      <Body {...props} />
    </TipProvider>
  )
}
