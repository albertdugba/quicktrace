/** @jsxImportSource preact */
import type { RenderFacts } from './render-facts'
import { triggerLabel } from './render-words'

// One dot per component, or per group when there are many.
const MAX_DOTS = 120

interface DotClassOptions {
  isMount: boolean
  index: number
  dots: number
  wastedDots: number
}

function dotClass({ isMount, index, dots, wastedDots }: DotClassOptions) {
  if (isMount) return 'mount'
  if (index >= dots - wastedDots) return 'wasted'
  return ''
}

/** The trigger, then a dot for every component it rendered; the needless ones stand out. */
export function RenderCascade({ facts }: { facts: RenderFacts }) {
  const { rendered, wasted, isMount, trigger } = facts
  const perDot = Math.max(1, Math.ceil(rendered / MAX_DOTS))
  const dots = Math.max(1, Math.ceil(rendered / perDot))
  const wastedDots = Math.round((wasted / Math.max(1, rendered)) * dots)

  return (
    <>
      <div class="qt-cascade">
        <span class="chip">{triggerLabel(isMount, trigger)}</span>
        <span class="arrow" aria-hidden="true" />
        <div
          class="qt-dots"
          role="img"
          aria-label={`${rendered} components rendered, ${wasted} only because their parent did`}
        >
          {Array.from({ length: dots }, (_, index) => (
            <i
              class={dotClass({ isMount, index, dots, wastedDots })}
              style={{ animationDelay: `${Math.min(index, 60) * 6}ms` }}
            />
          ))}
        </div>
      </div>

      <div class="qt-track-ends">
        <span class="num">
          {rendered.toLocaleString()} components{perDot > 1 ? ` · 1 dot = ${perDot}` : ''}
        </span>
        {!isMount && wasted > 0 && <span class="num legend-wasted">{wasted.toLocaleString()} didn't need to</span>}
      </div>
    </>
  )
}
