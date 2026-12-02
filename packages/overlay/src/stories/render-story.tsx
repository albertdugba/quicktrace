/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import { ms, num } from './measure'
import { Code, Steps, type Tone, Track } from './primitives'

export function RenderStory({ issue }: { issue: Issue }) {
  const rendered = num(issue, 'componentsRendered') || issue.renders?.reduce((s, r) => s + r.count, 0) || 0
  const wasted = num(issue, 'rerenderedOnlyBecauseParent')
  const cause = String(issue.details.cause ?? 'state')
  const mount = cause === 'initial' || cause === 'mount'
  const trigger = issue.renders?.find((r) => r.isTrigger)?.component ?? issue.callSite?.functionName
  const byTime = [...(issue.renders ?? [])].sort((a, b) => b.selfMs - a.selfMs)
  const totalMs = num(issue, 'renderMs') || issue.value
  const top = byTime.slice(0, 3)
  const widest = [...(issue.renders ?? [])].sort((a, b) => b.count - a.count)[0]
  const why = (r: NonNullable<typeof widest>) =>
    r.reasons.includes('context') ? (
      'the context they read changed'
    ) : r.reasons.find((x) => x.startsWith('props.')) ? (
      <>
        prop <Code>{r.reasons.find((x) => x.startsWith('props.'))!.slice(6)}</Code> changed
      </>
    ) : r.reasons.includes('parent') ? (
      'their parent re-rendered'
    ) : r.reasons.includes('state') ? (
      'their own state changed'
    ) : undefined
  const rest = Math.max(0, totalMs - top.reduce((s, r) => s + r.selfMs, 0))

  // One dot per component, or per group when there are many.
  const DOTS = 120
  const per = Math.max(1, Math.ceil(rendered / DOTS))
  const dots = Math.max(1, Math.ceil(rendered / per))
  const wastedDots = Math.round((wasted / Math.max(1, rendered)) * dots)
  return (
    <>
      <div class="qt-cascade">
        <span class="chip">{mount ? 'First render' : trigger ? <>&lt;{trigger}&gt; state</> : 'State change'}</span>
        <span class="arrow" aria-hidden="true" />
        <div
          class="qt-dots"
          role="img"
          aria-label={`${rendered} components rendered, ${wasted} only because their parent did`}
        >
          {Array.from({ length: dots }, (_, i) => (
            <i
              class={mount ? 'mount' : i >= dots - wastedDots ? 'wasted' : ''}
              style={{ animationDelay: `${Math.min(i, 60) * 6}ms` }}
            />
          ))}
        </div>
      </div>
      <div class="qt-track-ends">
        <span class="num">
          {rendered.toLocaleString()} components{per > 1 ? ` · 1 dot = ${per}` : ''}
        </span>
        {!mount && wasted > 0 && <span class="num legend-wasted">{wasted.toLocaleString()} didn't need to</span>}
      </div>
      {top.length > 0 && (
        <Track
          segs={[
            ...top.map((r, i) => ({
              ms: r.selfMs,
              label: `<${r.component}>`,
              tone: (i === 0 ? 'bad' : 'mid') as Tone,
            })),
            { ms: rest, label: 'Others', tone: 'quiet' },
          ]}
          total={Math.max(totalMs, 1)}
          start="RenderStory time"
          end={ms(totalMs)}
        />
      )}
      <Steps
        steps={[
          {
            text: mount ? (
              'The page rendered for the first time'
            ) : trigger ? (
              <>
                State changed in <Code>&lt;{trigger}&gt;</Code>
              </>
            ) : (
              'State changed'
            ),
            at: '0ms',
          },
          {
            text: (
              <>
                React {mount ? 'mounted' : 're-rendered'} {rendered.toLocaleString()} components
              </>
            ),
            at: ms(totalMs),
            tone: 'bad',
          },
          !mount &&
            widest &&
            widest.count > 1 &&
            why(widest) && {
              text: (
                <>
                  {widest.count.toLocaleString()} × <Code>&lt;{widest.component}&gt;</Code> re-rendered because{' '}
                  {why(widest)}
                </>
              ),
              tone: 'bad' as Tone,
            },
          !mount &&
            wasted > 0 && {
              text: (
                <>
                  <strong>{wasted.toLocaleString()}</strong> only because their parent did; props, state and context
                  were unchanged
                </>
              ),
              tone: 'bad' as Tone,
            },
          top[0] && {
            text: (
              <>
                The slowest was <Code>&lt;{top[0].component}&gt;</Code>
                {top[0].count > 1 ? ` (×${top[0].count.toLocaleString()})` : ''}
                {!mount && top[0] !== widest && why(top[0]) ? <>, re-rendered because {why(top[0])}</> : null}
              </>
            ),
            at: ms(top[0].selfMs),
          },
        ]}
      />
    </>
  )
}
