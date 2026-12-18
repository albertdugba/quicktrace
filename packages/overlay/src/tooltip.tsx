/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'
import { createContext } from 'preact'
import { useCallback, useContext, useRef, useState } from 'preact/hooks'
import { useFloating } from './floating'
import type { Tip, TipApi } from './tooltip/tip-types'
import { useLabelTips } from './tooltip/use-label-tips'
import { useTipController } from './tooltip/use-tip-controller'

const TipContext = createContext<TipApi | null>(null)

const OPEN_DELAY = 380

/**
 * One floating layer for every tooltip in the overlay, positioned by Floating
 * UI so it flips and shifts instead of being clipped. Two ways in:
 * - `data-tip="Label"` on any element: a short label (event delegation, no wiring);
 * - `useTip(() => <Card />)`: a rich hover card.
 */
export function TipProvider({ children }: { children: ComponentChildren }) {
  const [tip, api] = useTipController()
  const root = useRef<HTMLDivElement>(null)

  useLabelTips(root, api)

  return (
    <TipContext.Provider value={api}>
      <div ref={root} style={{ display: 'contents' }}>
        {children}
      </div>
      {tip?.anchor.isConnected && <TipCard key={tip.kind + String(tip.content)} tip={tip} api={api} />}
    </TipContext.Provider>
  )
}

interface TipCardProps {
  tip: Tip
  api: TipApi
}

function TipCard({ tip, api }: TipCardProps) {
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  useFloating(tip.anchor, element, {
    placement: tip.kind === 'card' ? 'top-start' : 'top',
    gap: tip.kind === 'card' ? 8 : 6,
  })
  return (
    <div
      ref={setElement}
      class={`qt-tip ${tip.kind}${tip.kind === 'card' ? ' surface' : ''}${tip.interactive ? ' interactive' : ''}`}
      role="tooltip"
      onMouseEnter={tip.interactive ? api.hold : undefined}
      onMouseLeave={tip.interactive ? () => api.close() : undefined}
    >
      {tip.content}
    </div>
  )
}

interface UseTipOptions {
  interactive?: boolean
  delay?: number
}

/** Spread the returned handlers onto any element to give it a rich hover card. */
export function useTip(content: () => ComponentChildren, options: UseTipOptions = {}) {
  const api = useContext(TipContext)
  const show = useCallback(
    (event: Event) => {
      api?.open(
        {
          content: content(),
          anchor: event.currentTarget as Element,
          kind: 'card',
          interactive: !!options.interactive,
        },
        options.delay ?? OPEN_DELAY,
      )
    },
    [api, content, options.interactive, options.delay],
  )
  const hide = useCallback(() => api?.close(), [api])

  return { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide }
}
