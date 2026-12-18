import { autoUpdate, computePosition, flip, offset, type Placement, shift, size } from '@floating-ui/dom'
import { useLayoutEffect } from 'preact/hooks'

export type { Placement }

interface UseFloatingOptions {
  placement?: Placement
  gap?: number
  fitHeight?: boolean
  maxHeight?: number
}

/**
 * Keeps a floating element (tooltip, hover card, menu) attached to its anchor
 * with Floating UI: offset from it, flipped to the other side when there's no
 * room, shifted to stay on screen, and capped in height. `autoUpdate` follows
 * scrolling, resizing and the panel moving.
 *
 * `position: fixed` throughout, so the panel's own clipping never cuts it off.
 */
export function useFloating(
  anchor: Element | null,
  floating: HTMLElement | null,
  { placement = 'top', gap = 8, fitHeight = false, maxHeight = Infinity }: UseFloatingOptions = {},
) {
  useLayoutEffect(() => {
    if (!anchor || !floating) return
    const update = () =>
      computePosition(anchor, floating, {
        strategy: 'fixed',
        placement,
        middleware: [
          offset(gap),
          flip({ padding: 8 }),
          shift({ padding: 8 }),
          ...(fitHeight
            ? [
                size({
                  padding: 8,
                  apply: ({ availableHeight }) => {
                    floating.style.maxHeight = `${Math.min(maxHeight, Math.max(120, Math.floor(availableHeight)))}px`
                  },
                }),
              ]
            : []),
        ],
      }).then(({ x, y, placement: final }) => {
        floating.style.left = `${x}px`
        floating.style.top = `${y}px`
        // Animations slide in from the anchor's side.
        floating.dataset.side = final.split('-')[0]
      })
    return autoUpdate(anchor, floating, update)
  }, [anchor, floating, placement, gap, fitHeight, maxHeight])
}
