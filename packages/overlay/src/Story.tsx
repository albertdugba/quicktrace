/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { formatValue } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'

/**
 * "What happened", told as a short sequence over a diagram drawn to scale.
 * Neutral tones for normal work; the severity colour only on the part that
 * went wrong, so the eye lands on the problem first.
 */

type Tone = 'bad' | 'mid' | 'quiet'
interface Seg {
  ms: number
  label: string
  tone: Tone
}

const FRAME_MS = 1000 / 60
const fileOf = (url = '') => url.split('?')[0]!.split('/').pop() || url
const num = (issue: Issue, key: string) => Number(issue.details[key] ?? 0)
const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${Math.round(v)}ms`)

/** The function the issue is about: call site, else the hottest app function. */
function culpritFn(issue: Issue): string | undefined {
  const fn = issue.callSite?.functionName || issue.profile?.find((p) => !p.library && p.functionName !== '(anonymous)')?.functionName
  return fn && !/^[A-Z]/.test(fn) ? `${fn}()` : fn ? `<${fn}>` : undefined
}

export function Story({ issue }: { issue: Issue }) {
  const body = storyFor(issue)
  if (!body) return null
  return (
    <section class={`qt-section qt-story ${issue.severity}`}>
      <h4>What happened</h4>
      {body}
    </section>
  )
}

function storyFor(issue: Issue): ComponentChildren | null {
  switch (issue.kind) {
    case 'slow-interaction':
      return <Interaction issue={issue} />
    case 'long-frame':
      return <LongFrame issue={issue} />
    case 'slow-render':
      return <Render issue={issue} />
    case 'forced-reflow':
      return <Reflow issue={issue} />
    case 'layout-shift':
      return <Shift issue={issue} />
    case 'oversized-image':
      return <Oversized issue={issue} />
    case 'heavy-resource':
      return <Heavy issue={issue} />
    case 'slow-lcp':
      return <Lcp issue={issue} />
    case 'render-blocking':
      return <Blocking issue={issue} />
  }
}

/* ── Primitives ─────────────────────────────────────────── */

/** A horizontal track to scale, with an optional budget marker. */
function Track({ segs, total, budget, start, end }: { segs: Seg[]; total: number; budget?: number; start?: string; end?: string }) {
  const pct = (v: number) => `${Math.min(100, (v / total) * 100)}%`
  return (
    <div class="qt-track-wrap">
      <div class="qt-track">
        {segs.map((s, i) =>
          s.ms > 0 ? (
            <span class={`seg ${s.tone}`} style={{ width: pct(s.ms), animationDelay: `${i * 50}ms` }} data-tip={`${s.label} · ${ms(s.ms)}`}>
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
function Steps({ steps }: { steps: Array<{ text: ComponentChildren; at?: string; tone?: Tone } | false | undefined> }) {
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

const Code = ({ children }: { children: ComponentChildren }) => <code>{children}</code>

/* ── Stories ────────────────────────────────────────────── */

function Interaction({ issue }: { issue: Issue }) {
  const event = String(issue.details.event ?? 'click')
  const verb = event.startsWith('key') ? 'Pressed a key' : event.startsWith('pointer') || event === 'click' ? 'Clicked' : `Fired ${event}`
  const target = issue.element?.label ? <> on <Code>{issue.element.label}</Code></> : null
  const delay = num(issue, 'inputDelay')
  const work = num(issue, 'processing')
  const paint = num(issue, 'presentationDelay')
  const processing = issue.phases?.find((p) => p.name === 'Processing')
  // Frame data often names the framework's dispatcher; CPU samples name your code.
  const hot = issue.profile?.filter((p) => !p.library && p.selfMs > 0).sort((a, b) => b.selfMs - a.selfMs)[0]
  const appPart = processing?.parts.filter((p) => !p.library).sort((a, b) => b.ms - a.ms)[0]
  const top = hot
    ? { label: `${hot.functionName}()`, ms: Math.min(work, hot.selfMs) }
    : appPart

  // Split processing into its biggest part and the rest, so the culprit has its own block.
  const segs: Seg[] = [
    { ms: delay, label: 'Waiting', tone: 'mid' },
    ...(top && top.ms >= work * 0.25
      ? [
          { ms: top.ms, label: top.label, tone: (work >= paint ? 'bad' : 'mid') as Tone },
          { ms: Math.max(0, work - top.ms), label: 'Other handlers', tone: 'mid' as Tone },
        ]
      : [{ ms: work, label: 'Your handlers', tone: (work >= paint ? 'bad' : 'mid') as Tone }]),
    { ms: paint, label: 'Rendering', tone: paint > work ? 'bad' : 'quiet' },
  ]
  const budget = issue.threshold.needsImprovement
  return (
    <>
      <Track segs={segs} total={Math.max(issue.value, budget) * 1.04} budget={budget} start={verb} end="Next paint" />
      <Steps
        steps={[
          { text: <>{verb}{target}</>, at: '0ms' },
          delay >= 10 && { text: 'The main thread was busy, so the event waited', at: `+${ms(delay)}`, tone: 'mid' },
          {
            text: top ? <>Your handlers ran, mostly <Code>{top.label}</Code></> : 'Your event handlers ran',
            at: `+${ms(work)}`,
            tone: work >= paint ? 'bad' : 'quiet',
          },
          { text: 'Style, layout and paint for the next frame', at: `+${ms(paint)}`, tone: paint > work ? 'bad' : 'quiet' },
          { text: <>The screen updated {issue.value > budget ? <strong>{ms(issue.value - budget)} over budget</strong> : null}</>, at: ms(issue.value) },
        ]}
      />
    </>
  )
}

function LongFrame({ issue }: { issue: Issue }) {
  const frame = num(issue, 'frameDuration') || issue.value + 50
  const script = Math.min(frame, num(issue, 'scriptTime'))
  const layout = Math.min(frame - script, num(issue, 'styleAndLayout'))
  const other = Math.max(0, frame - script - layout)
  const missed = Math.max(1, Math.round(frame / FRAME_MS) - 1)
  const fn = culpritFn(issue)
  const busy = issue.profile?.filter((p) => !p.library && p.selfMs > 0) ?? []
  const named = busy.filter((p) => p.functionName !== '(anonymous)')
  const hot = (named.length ? named : busy).slice(0, 2)
  const pad = 3 // normal frames either side, for scale
  const total = frame + pad * 2 * FRAME_MS
  const w = (v: number) => `${(v / total) * 100}%`
  return (
    <>
      <div class="qt-frames" aria-label={`One frame took ${ms(frame)}, about ${missed} frames were missed`}>
        {Array.from({ length: pad }, () => <span class="frame" style={{ width: w(FRAME_MS) }} />)}
        <span class="frame long" style={{ width: w(frame), '--tick': `${(FRAME_MS / frame) * 100}%` }}>
          <span class="part bad" style={{ flex: script || 0.001 }}>{script / frame > 0.3 && <span class="seg-label">{fn ?? 'Script'}</span>}</span>
          {layout > 0 && <span class="part mid" style={{ flex: layout }}>{layout / frame > 0.3 && <span class="seg-label">Layout</span>}</span>}
          {other > 0 && <span class="part quiet" style={{ flex: other }} />}
        </span>
        {Array.from({ length: pad }, () => <span class="frame" style={{ width: w(FRAME_MS) }} />)}
      </div>
      <div class="qt-track-ends">
        <span>Frames every 16ms</span>
        <span class="num">≈ {missed} frames never drawn</span>
      </div>
      <Steps
        steps={[
          { text: fn ? <><Code>{fn}</Code> started running</> : 'A script started running', at: '0ms' },
          ...hot.map((h) => ({ text: <><Code>{h.functionName}()</Code> kept the thread busy</>, at: ms(h.selfMs), tone: 'bad' as Tone })),
          !hot.length && script > 0 && { text: 'Script ran without yielding', at: ms(script), tone: 'bad' as Tone },
          layout > 0 && { text: 'Then style and layout', at: ms(layout), tone: 'mid' as Tone },
          { text: <>The page could not respond or animate for <strong>{ms(frame)}</strong></>, at: ms(frame) },
        ]}
      />
    </>
  )
}

function Render({ issue }: { issue: Issue }) {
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
    r.reasons.includes('context') ? 'the context they read changed'
    : r.reasons.find((x) => x.startsWith('props.')) ? <>prop <Code>{r.reasons.find((x) => x.startsWith('props.'))!.slice(6)}</Code> changed</>
    : r.reasons.includes('parent') ? 'their parent re-rendered'
    : r.reasons.includes('state') ? 'their own state changed'
    : undefined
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
        <div class="qt-dots" aria-label={`${rendered} components rendered, ${wasted} only because their parent did`}>
          {Array.from({ length: dots }, (_, i) => (
            <i class={mount ? 'mount' : i >= dots - wastedDots ? 'wasted' : ''} style={{ animationDelay: `${Math.min(i, 60) * 6}ms` }} />
          ))}
        </div>
      </div>
      <div class="qt-track-ends">
        <span class="num">{rendered.toLocaleString()} components{per > 1 ? ` · 1 dot = ${per}` : ''}</span>
        {!mount && wasted > 0 && <span class="num legend-wasted">{wasted.toLocaleString()} didn't need to</span>}
      </div>
      {top.length > 0 && (
        <Track
          segs={[...top.map((r, i) => ({ ms: r.selfMs, label: `<${r.component}>`, tone: (i === 0 ? 'bad' : 'mid') as Tone })), { ms: rest, label: 'Others', tone: 'quiet' }]}
          total={Math.max(totalMs, 1)}
          start="Render time"
          end={ms(totalMs)}
        />
      )}
      <Steps
        steps={[
          { text: mount ? 'The page rendered for the first time' : trigger ? <>State changed in <Code>&lt;{trigger}&gt;</Code></> : 'State changed', at: '0ms' },
          { text: <>React {mount ? 'mounted' : 're-rendered'} {rendered.toLocaleString()} components</>, at: ms(totalMs), tone: 'bad' },
          !mount && widest && widest.count > 1 && why(widest) && { text: <>{widest.count.toLocaleString()} × <Code>&lt;{widest.component}&gt;</Code> re-rendered because {why(widest)}</>, tone: 'bad' as Tone },
          !mount && wasted > 0 && { text: <><strong>{wasted.toLocaleString()}</strong> only because their parent did; props, state and context were unchanged</>, tone: 'bad' as Tone },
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

function Reflow({ issue }: { issue: Issue }) {
  const reads = num(issue, 'layoutReads')
  const via = String(issue.details.readVia ?? 'offsetHeight').split(',')[0]!.trim()
  const fn = culpritFn(issue)
  if (!reads) {
    // Frame-level detection: we know how much of the script was forced layout, not each read.
    const script = num(issue, 'scriptDuration')
    return (
      <>
        <Track
          segs={[{ ms: issue.value, label: 'Forced layout', tone: 'bad' }, { ms: Math.max(0, script - issue.value), label: 'Script', tone: 'quiet' }]}
          total={Math.max(script, issue.value)}
          start={fn ?? 'Script'}
          end={ms(script)}
        />
        <Steps
          steps={[
            { text: fn ? <><Code>{fn}</Code> changed the page, then read its layout</> : 'A script changed the page, then read its layout', at: '0ms' },
            { text: 'The browser had to stop and calculate layout synchronously', at: ms(issue.value), tone: 'bad' },
            { text: 'Repeat it once more and Quicktrace will capture the exact line' },
          ]}
        />
      </>
    )
  }
  const cycles = Math.min(7, reads)
  return (
    <>
      <div class="qt-saw" aria-label="Write, read and layout repeating">
        <div class="row">
          <span class="row-label">Now</span>
          <div class="cells">
            {Array.from({ length: cycles }, (_, i) => (
              <>
                <span class="w" style={{ animationDelay: `${i * 70}ms` }}>W</span>
                <span class="l" style={{ animationDelay: `${i * 70 + 35}ms` }}>R</span>
              </>
            ))}
            <span class="more num">× {reads.toLocaleString()}</span>
          </div>
        </div>
        <div class="row">
          <span class="row-label">Batched</span>
          <div class="cells">
            <span class="r">R</span>
            <span class="r">R</span>
            <span class="dots">…</span>
            <span class="w">W</span>
            <span class="w">W</span>
            <span class="dots">…</span>
            <span class="more num">1 layout</span>
          </div>
        </div>
      </div>
      <div class="qt-saw-legend">
        <span><i class="w" /> write style</span>
        <span><i class="l" /> read → forced layout</span>
      </div>
      <Steps
        steps={[
          { text: fn ? <><Code>{fn}</Code> changed an element's style</> : "Code changed an element's style" },
          { text: <>Then read <Code>{via}</Code>, so the browser recalculated layout on the spot</>, tone: 'bad' },
          { text: <>That happened <strong>{reads.toLocaleString()} times</strong>, about {num(issue, 'avgReadMs').toFixed(2)}ms each</>, at: ms(issue.value), tone: 'bad' },
          { text: 'Read everything first, then write: one layout instead of thousands' },
        ]}
      />
    </>
  )
}

function Shift({ issue }: { issue: Issue }) {
  const dy = num(issue, 'verticalMovePx')
  // Name components when they differ; within one component, name the elements.
  const bare = (label = '') => label.replace(/^<[^>]+>\s*/, '')
  const same = !!issue.culprit?.component && issue.culprit.component === issue.element?.component
  const moved = issue.element?.component && !same ? `<${issue.element.component}>` : bare(issue.element?.label) || 'Content'
  const culprit = issue.culprit ? (issue.culprit.component && !same ? `<${issue.culprit.component}>` : bare(issue.culprit.label)) : undefined
  const push = Math.min(46, Math.max(10, Math.abs(dy) / 6))
  return (
    <>
      <div class="qt-shift">
        <figure>
          <div class="screen">
            <span class="bar" />
            <span class="block moved">{moved}</span>
            <span class="block" />
          </div>
          <figcaption>Before</figcaption>
        </figure>
        <span class="arrow" aria-hidden="true" />
        <figure>
          <div class="screen">
            <span class="bar" />
            <span class="block inserted" style={{ height: `${push}px` }}>{culprit ?? '?'}</span>
            <span class="block moved shifted">{moved}</span>
          </div>
          <figcaption>
            After <span class="num">· {Math.abs(dy)}px {dy >= 0 ? 'down' : 'up'}</span>
          </figcaption>
        </figure>
      </div>
      <Steps
        steps={[
          { text: <><Code>{moved}</Code> was painted and readable</>, at: '0ms' },
          culprit
            ? { text: <><Code>{culprit}</Code> was inserted above it, with no space reserved</>, at: `${num(issue, 'atMs')}ms`, tone: 'bad' as Tone }
            : { text: 'Something above it changed size or appeared', at: `${num(issue, 'atMs')}ms`, tone: 'bad' as Tone },
          { text: <>It jumped {Math.abs(dy)}px; layout shift score <strong>{issue.value}</strong></> },
        ]}
      />
    </>
  )
}

function Oversized({ issue }: { issue: Issue }) {
  const [nw, nh] = String(issue.details.naturalSize ?? '0×0').split('×').map(Number) as [number, number]
  const [sw, sh] = String(issue.details.displayedSize ?? '0×0').split('×').map(Number) as [number, number]
  if (!nw || !sw) return null
  const dpr = num(issue, 'devicePixelRatio') || 1
  const wasted = Math.max(0, 1 - 1 / issue.value)
  const W = 100, H = (nh / nw) * 100
  return (
    <>
      <div class="qt-pixels">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMinYMin meet" role="img" aria-label={`Downloaded ${nw}×${nh}, shown at ${sw}×${sh}`}>
          <rect class="natural" x="0.5" y="0.5" width={W - 1} height={H - 1} rx="1.5" />
          <rect class="shown" x="0.5" y="0.5" width={Math.max(1.5, ((sw * dpr) / nw) * W)} height={Math.max(1.5, ((sh * dpr) / nh) * H)} rx="1" />
        </svg>
        <div class="qt-pixels-legend">
          <span><i class="natural" /> Downloaded <b class="num">{nw}×{nh}</b></span>
          <span><i class="shown" /> Shown <b class="num">{sw}×{sh}</b>{dpr > 1 ? ` @${dpr}×` : ''}</span>
        </div>
      </div>
      <Steps
        steps={[
          { text: <>The browser downloaded and decoded {(nw * nh / 1e6).toFixed(1)} million pixels{num(issue, 'bytes') ? ` (${formatValue(num(issue, 'bytes'), 'bytes')})` : ''}</> },
          { text: <>It displayed them in a {sw}×{sh} box: <strong>{Math.round(wasted * 100)}% were thrown away</strong></>, tone: 'bad' },
          { text: <>A {num(issue, 'suggestedWidth') || sw}px-wide version looks identical</> },
        ]}
      />
    </>
  )
}

function Heavy({ issue }: { issue: Issue }) {
  const budget = issue.threshold.needsImprovement
  const poor = issue.threshold.poor
  // Slow 4G as used by Lighthouse: about 1.6 Mbps down.
  const slow4g = (issue.value * 8) / 1_600_000
  return (
    <>
      <Track
        segs={[{ ms: Math.min(issue.value, budget), label: 'Budget', tone: 'quiet' }, { ms: Math.max(0, issue.value - budget), label: 'Over budget', tone: 'bad' }]}
        total={Math.max(issue.value, poor) * 1.04}
        budget={budget}
        start="0"
        end={formatValue(issue.value, 'bytes')}
      />
      <Steps
        steps={[
          { text: <><Code>{fileOf(issue.resourceURL)}</Code> weighs {formatValue(issue.value, 'bytes')}</>, tone: 'bad' },
          { text: 'Here it loaded quickly: the dev server is on your machine', at: ms(num(issue, 'loadMs')) },
          { text: <>On a slow 4G phone that's about <strong>{slow4g.toFixed(1)}s</strong> of downloading</>, at: `${slow4g.toFixed(1)}s`, tone: 'bad' },
        ]}
      />
    </>
  )
}

function Lcp({ issue }: { issue: Issue }) {
  const ttfb = num(issue, 'ttfb')
  const load = issue.details.isImage ? num(issue, 'resourceLoad') : 0
  const rest = Math.max(0, issue.value - ttfb - load)
  const budget = issue.threshold.needsImprovement
  const label = issue.element?.label ?? 'The largest element'
  return (
    <>
      <Track
        segs={[
          { ms: ttfb, label: 'Server', tone: 'quiet' },
          { ms: load, label: 'Image download', tone: 'mid' },
          { ms: rest, label: 'Waiting to render', tone: 'bad' },
        ]}
        total={Math.max(issue.value, budget) * 1.04}
        budget={budget}
        start="Navigation"
        end="Largest paint"
      />
      <Steps
        steps={[
          { text: 'The page started loading', at: '0ms' },
          ttfb > 0 && { text: 'The server sent the first byte', at: ms(ttfb) },
          load > 0 && { text: 'The image downloaded', at: `+${ms(load)}`, tone: 'mid' as Tone },
          { text: <>Then nothing big appeared for {ms(rest)}: rendering waited on code or data</>, at: `+${ms(rest)}`, tone: 'bad' },
          { text: <><Code>{label}</Code> finally painted</>, at: ms(issue.value) },
        ]}
      />
    </>
  )
}

function Blocking({ issue }: { issue: Issue }) {
  const file = fileOf(issue.resourceURL)
  return (
    <>
      <div class="qt-blank">
        <span class="blank" style={{ width: '72%' }}>
          <span class="seg-label">Blank screen</span>
        </span>
        <span class="painted">
          <span class="seg-label">Paint</span>
        </span>
      </div>
      <div class="qt-track-ends">
        <span>HTML arrives</span>
        <span class="num">{file} arrives · {ms(issue.value)}</span>
      </div>
      <Steps
        steps={[
          { text: <>The HTML asked for <Code>{file}</Code> in the &lt;head&gt;</>, at: '0ms' },
          { text: <>The browser paints nothing until it arrives: <strong>{ms(issue.value)}</strong> of blank screen</>, tone: 'bad' },
          { text: 'Inline the critical CSS, and load the rest without blocking' },
        ]}
      />
    </>
  )
}
