const FLY_IN_MS = 320
export const FLY_BACK_MS = 220
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
const ARC_LIFT_PX = 18

/** Keyframes for the Tracer's hop between the dock and the panel's edge: a short arc through the midpoint. */
export function flightFrames(from: DOMRect, to: DOMRect, isReturning: boolean): Keyframe[] {
  const dx = from.left - to.left
  const dy = from.top - to.top
  const scale = from.width / to.width
  const away = `translate(${dx}px, ${dy}px) scale(${scale})`
  const mid = `translate(${dx * 0.5}px, ${dy * 0.5 - ARC_LIFT_PX}px) scale(${(1 + scale) / 2})`
  const frames = [{ transform: away }, { transform: mid, offset: 0.5 }, { transform: 'none' }]
  return isReturning ? frames.reverse() : frames
}

/** Animates `el` from `from` to its place at `to`, or back out when returning. */
export function fly(el: HTMLElement, from: DOMRect, to: DOMRect, isReturning: boolean): Animation {
  // Hover lean and idle drift would add to the flight's transform and wobble it.
  el.classList.add('flying')
  const animation = el.animate(flightFrames(from, to, isReturning), {
    duration: isReturning ? FLY_BACK_MS : FLY_IN_MS,
    easing: EASE_OUT,
    fill: isReturning ? 'forwards' : 'none',
  })
  if (!isReturning) {
    const land = () => el.classList.remove('flying')
    animation.finished.then(land, land)
  }
  return animation
}
