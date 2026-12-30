import type { Issue, ThreadFrame } from '@quicktrace/core'

export interface FreezePart {
  label: string
  ms: number
  isCulprit: boolean
}

const MIN_PART_MS = 1

export function freezeParts(issue: Issue, issues: Issue[], frame: ThreadFrame): FreezePart[] {
  const inFrame = issues.filter((candidate) => frame.causes.includes(candidate.fingerprint))
  const scripts = frame.slices.filter((slice) => slice.kind === 'script')
  const scriptMs = total(scripts.map((slice) => slice.duration))
  const drawMs = total(frame.slices.filter((slice) => slice.kind === 'render').map((slice) => slice.duration))

  const measuredLayout = Math.max(
    total(scripts.map((slice) => slice.forcedLayout)),
    ...inFrame.filter((candidate) => candidate.kind === 'forced-reflow').map((candidate) => candidate.value),
  )
  const layoutMs = Math.min(scriptMs, measuredLayout)
  const isAboutCode = issue.kind === 'long-frame' || issue.kind === 'slow-interaction'
  const renderMs = isAboutCode
    ? 0
    : Math.min(
        scriptMs - layoutMs,
        Math.max(0, ...inFrame.filter(({ kind }) => kind === 'slow-render').map(({ value }) => value)),
      )

  const reads = Number(issue.kind === 'forced-reflow' ? issue.details.layoutReads : 0)
  return [
    { label: 'Rendering components', ms: renderMs, isCulprit: issue.kind === 'slow-render' },
    {
      label: reads > 1 ? `Layout, ${reads.toLocaleString()} times` : 'Forced layout',
      ms: layoutMs,
      isCulprit: issue.kind === 'forced-reflow',
    },
    { label: isAboutCode ? 'Your code' : 'Other code', ms: scriptMs - layoutMs - renderMs, isCulprit: isAboutCode },
    { label: 'Drawing', ms: drawMs, isCulprit: false },
  ].filter((part) => part.ms >= MIN_PART_MS)
}

const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0)
