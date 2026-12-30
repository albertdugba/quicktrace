const FLY_IN_MS = 320
export const FLY_BACK_MS = 220
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
const ARC_LIFT_PX = 18

/** Keyframes for the Tracer's hop between the dock and the panel's edge: a short arc through the midpoint. */
export function flightFrames(from: DOMRect, to: DOMRect, isReturning: boolean): Keyframe[] {
  const deltaX = from.left + from.width / 2 - (to.left + to.width / 2)
  const deltaY = from.top + from.height / 2 - (to.top + to.height / 2)
  const scale = from.width / to.width
  const away = `translate(${deltaX}px, ${deltaY}px) scale(${scale})`
  const mid = `translate(${deltaX * 0.5}px, ${deltaY * 0.5 - ARC_LIFT_PX}px) scale(${(1 + scale) / 2})`
  const frames = [{ transform: away }, { transform: mid, offset: 0.5 }, { transform: 'none' }]

  return isReturning ? frames.reverse() : frames
}

interface FlyOptions {
  element: HTMLElement
  from: DOMRect
  to: DOMRect
  isReturning: boolean
}

/** Animates `el` from `from` to its place at `to`, or back out when returning. */
export function fly({ element, from, to, isReturning }: FlyOptions): Animation {
  // Hover lean and idle drift would add to the flight's transform and wobble it.
  element.classList.add('flying')
  const animation = element.animate(flightFrames(from, to, isReturning), {
    duration: isReturning ? FLY_BACK_MS : FLY_IN_MS,
    easing: EASE_OUT,
    fill: isReturning ? 'forwards' : 'none',
  })

  if (!isReturning) {
    const land = () => element.classList.remove('flying')
    animation.finished.then(land, land)
  }

  return animation
}
