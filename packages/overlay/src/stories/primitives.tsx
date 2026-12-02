/** @jsxImportSource preact */

import type { ComponentChildren } from 'preact'
import { ms } from './measure'

export type Tone = 'bad' | 'mid' | 'quiet'

export interface Seg {
  ms: number
  label: string
  tone: Tone
}

/** A horizontal track to scale, with an optional budget marker. */
export function Track({
  segs,
  total,
  budget,
  start,
  end,
}: {
  segs: Seg[]
  total: number
  budget?: number
  start?: string
  end?: string
}) {
  const pct = (v: number) => `${Math.min(100, (v / total) * 100)}%`
  return (
    <div class="qt-track-wrap">
      <div class="qt-track">
        {segs.map((s, i) =>
          s.ms > 0 ? (
            <span
              class={`seg ${s.tone}`}
              style={{ width: pct(s.ms), animationDelay: `${i * 50}ms` }}
              data-tip={`${s.label} · ${ms(s.ms)}`}
            >
              {(s.ms / total) * 100 > 22 && <span class="seg-label">{s.label}</span>}
            </span>
          ) : null,
        )}
        {budget !== undefined && budget < total && (
          <span class="budget" style={{ left: pct(budget) }}>
            <span>budget</span>
          </span>
        )}
      </div>
      {(start || end) && (
        <div class="qt-track-ends">
          <span>{start}</span>
          <span>{end}</span>
        </div>
      )}
    </div>
  )
}

/** The narrative: a short vertical sequence, the bad step marked. */
export function Steps({
  steps,
}: {
  steps: Array<{ text: ComponentChildren; at?: string; tone?: Tone } | false | undefined>
}) {
  return (
    <ol class="qt-steps">
      {steps.filter(Boolean).map((s) => {
        const step = s as { text: ComponentChildren; at?: string; tone?: Tone }
        return (
          <li class={step.tone ?? 'quiet'}>
            <span class="text">{step.text}</span>
            {step.at && <span class="at num">{step.at}</span>}
          </li>
        )
      })}
    </ol>
  )
}

export const Code = ({ children }: { children: ComponentChildren }) => <code>{children}</code>
