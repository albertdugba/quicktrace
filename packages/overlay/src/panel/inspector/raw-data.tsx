/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { Icon } from '../../icons'
import { KeyValues, NodeRow } from '../parts'
import { camel, formatDetail } from '../text'

/** Details already shown elsewhere (the interaction phases, the event name). */
const SHOWN_ELSEWHERE = new Set(['inputDelay', 'processing', 'presentationDelay', 'event', 'invoker'])

const MAX_STACK_FRAMES = 6

type StackFrame = NonNullable<Issue['stack']>[number]
type ProfileFrame = NonNullable<Issue['profile']>[number]
type ComponentRender = NonNullable<Issue['renders']>[number]

function RawBlock({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <div class="raw-block">
      <h5>{title}</h5>
      {children}
    </div>
  )
}

function StackBlock({ stack }: { stack: StackFrame[] }) {
  return (
    <RawBlock title="Call stack">
      {stack.map((frame) => (
        <NodeRow
          key={`${frame.functionName}${frame.source?.line}`}
          name={frame.functionName || '(anonymous)'}
          library={frame.library}
          location={frame.source}
        />
      ))}
    </RawBlock>
  )
}

function ProfileBlock({ profile }: { profile: ProfileFrame[] }) {
  const hottest = Math.max(1, profile[0]!.totalMs)

  return (
    <RawBlock title="Hottest functions">
      {profile.map((frame) => (
        <NodeRow
          key={`${frame.functionName}${frame.source?.line}`}
          name={frame.functionName}
          library={frame.library}
          location={frame.source}
          value={`${frame.totalMs}ms`}
          share={frame.totalMs / hottest}
        />
      ))}
    </RawBlock>
  )
}

function RendersBlock({ renders }: { renders: ComponentRender[] }) {
  const slowest = Math.max(0.1, ...renders.map((render) => render.selfMs))

  return (
    <RawBlock title="Components rendered">
      {renders.map((render) => (
        <NodeRow
          key={render.component}
          name={`<${render.component}>`}
          count={render.count}
          tag={render.isTrigger ? 'cause' : undefined}
          note={render.reasons.join(', ')}
          location={render.source}
          value={`${render.selfMs}ms`}
          share={render.selfMs / slowest}
        />
      ))}
    </RawBlock>
  )
}

function rawPartsOf(issue: Issue) {
  return {
    measurements: Object.entries(issue.details).filter(([key]) => !SHOWN_ELSEWHERE.has(key)),
    stack: issue.stack && issue.stack.length > 1 ? issue.stack.slice(0, MAX_STACK_FRAMES) : [],
    profile: issue.profile ?? [],
    renders: issue.renders ?? [],
  }
}

/** Whether the issue has anything beyond what the panel already shows. */
export function hasRawData(issue: Issue): boolean {
  const { measurements, stack, profile, renders } = rawPartsOf(issue)
  return measurements.length + stack.length + profile.length + renders.length > 0
}

/** Everything measured, folded away for digging deeper. */
export function RawData({ issue }: { issue: Issue }) {
  if (!hasRawData(issue)) return null
  return (
    <details class="qt-raw">
      <summary>
        <Icon.chevronRight />
        Raw data
        <span class="meta">for digging deeper</span>
      </summary>
      <RawBlocks issue={issue} />
    </details>
  )
}

/** The measurements, stack, profile and renders, unwrapped, for a pane that folds them its own way. */
export function RawBlocks({ issue }: { issue: Issue }) {
  const { measurements, stack, profile, renders } = rawPartsOf(issue)
  return (
    <>
      {measurements.length > 0 && (
        <RawBlock title="Measurements">
          <KeyValues rows={measurements.map(([key, value]) => [camel(key), formatDetail(key, value)])} />
        </RawBlock>
      )}
      {stack.length > 0 && <StackBlock stack={stack} />}
      {profile.length > 0 && <ProfileBlock profile={profile} />}
      {renders.length > 0 && <RendersBlock renders={renders} />}
    </>
  )
}
