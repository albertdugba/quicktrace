/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'
import { createContext } from 'preact'
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { useFloating } from './floating'

interface Tip {
  content: ComponentChildren
  anchor: Element
  /** 'label' for short button hints, 'card' for rich hover cards. */
  kind: 'label' | 'card'
  /** Interactive cards stay open while the pointer moves into them (so links inside are clickable). */
  interactive: boolean
}

interface TipApi {
  open: (tip: Tip, delay: number) => void
  close: (now?: boolean) => void
  hold: () => void
}

const TipContext = createContext<TipApi | null>(null)

const OPEN_DELAY = 380
const LABEL_DELAY = 400
const CLOSE_DELAY = 140

/**
 * One floating layer for every tooltip in the overlay, positioned by Floating
 * UI so it flips and shifts instead of being clipped. Two ways in:
 * - `data-tip="Label"` on any element: a short label (event delegation, no wiring);
 * - `useTip(() => <Card />)`: a rich hover card.
 * Once a tooltip is showing, moving to a neighbour switches instantly.
 */
export function TipProvider({ children }: { children: ComponentChildren }) {
  const [tip, setTip] = useState<Tip | null>(null)
  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const visible = useRef(false)
  const root = useRef<HTMLDivElement>(null)

  const api = useMemo<TipApi>(
    () => ({
      open(next, delay) {
        clearTimeout(openTimer.current)
        clearTimeout(closeTimer.current)
        const show = () => {
          visible.current = true
          setTip(next)
        }
        if (visible.current) show()
        else openTimer.current = setTimeout(show, delay)
      },
      close(now = false) {
        clearTimeout(openTimer.current)
        clearTimeout(closeTimer.current)
        const hide = () => {
          visible.current = false
          setTip(null)
        }
        if (now) hide()
        else closeTimer.current = setTimeout(hide, CLOSE_DELAY)
      },
      hold() {
        clearTimeout(closeTimer.current)
      },
    }),
    [],
  )

  // `data-tip` labels, by delegation: any element in the overlay can have one.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const target = (e: Event) => (e.target as Element | null)?.closest?.('[data-tip]') as HTMLElement | null
    const over = (e: Event) => {
      const t = target(e)
      if (t?.dataset.tip)
        api.open({ content: t.dataset.tip, anchor: t, kind: 'label', interactive: false }, LABEL_DELAY)
    }
    const out = (e: Event) => {
      const t = target(e)
      const to = (e as PointerEvent).relatedTarget as Node | null
      if (t && !(to && t.contains(to))) api.close()
    }
    // Pressing the button is the answer to the hint: get out of the way.
    const press = (e: Event) => target(e) && api.close(true)
    el.addEventListener('pointerover', over)
    el.addEventListener('pointerout', out)
    el.addEventListener('focusin', over)
    el.addEventListener('focusout', out)
    el.addEventListener('pointerdown', press)
    return () => {
      el.removeEventListener('pointerover', over)
      el.removeEventListener('pointerout', out)
      el.removeEventListener('focusin', over)
      el.removeEventListener('focusout', out)
      el.removeEventListener('pointerdown', press)
    }
  }, [api])

  return (
    <TipContext.Provider value={api}>
      <div ref={root} style={{ display: 'contents' }}>
        {children}
      </div>
      {tip?.anchor.isConnected && <TipCard key={tip.kind + String(tip.content)} tip={tip} api={api} />}
    </TipContext.Provider>
  )
}

function TipCard({ tip, api }: { tip: Tip; api: TipApi }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  useFloating(tip.anchor, el, {
    placement: tip.kind === 'card' ? 'top-start' : 'top',
    gap: tip.kind === 'card' ? 8 : 6,
  })
  return (
    <div
      ref={setEl}
      class={`qt-tip ${tip.kind}${tip.kind === 'card' ? ' surface' : ''}${tip.interactive ? ' interactive' : ''}`}
      role="tooltip"
      onMouseEnter={tip.interactive ? api.hold : undefined}
      onMouseLeave={tip.interactive ? () => api.close() : undefined}
    >
      {tip.content}
    </div>
  )
}

/** Spread the returned handlers onto any element to give it a rich hover card. */
export function useTip(content: () => ComponentChildren, options: { interactive?: boolean; delay?: number } = {}) {
  const api = useContext(TipContext)
  const show = useCallback(
    (e: Event) => {
      api?.open(
        { content: content(), anchor: e.currentTarget as Element, kind: 'card', interactive: !!options.interactive },
        options.delay ?? OPEN_DELAY,
      )
    },
    [api, content, options.interactive, options.delay],
  )
  const hide = useCallback(() => api?.close(), [api])
  return { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide }
}
