import type { ElementRef } from '@quicktrace/protocol'
import { elementRef, isOwnNode, toRect } from '../../dom'
import type { LayoutShiftEntry } from '../../loaf'
import { routes } from '../../routes'
import { withElementSnippet } from '../../sourcemap'
import type { CollectorContext } from '../context'
import { navigationIdOf } from '../entry'

type ShiftSource = LayoutShiftEntry['sources'][number]

/** A shift source whose node is a real app element. */
export type MovedSource = ShiftSource & { node: Element }

/** Element labels start with their component (`<News> div.card`); drop it when the title names it. */
const bare = (label: string) => label.replace(/^<[^>]+>\s*/, '')

const nameOf = (element: ElementRef) => (element.component ? `<${element.component}>` : element.label)

/** Sources that are app elements; <body>/<html> "moving" is a viewport change, not something to fix. */
export function movedElements(entry: LayoutShiftEntry): MovedSource[] {
  return entry.sources.filter(
    (source): source is MovedSource =>
      source.node instanceof Element &&
      source.node !== document.body &&
      source.node !== document.documentElement &&
      !isOwnNode(source.node),
  )
}

const areaOf = (source: ShiftSource) => source.currentRect.width * source.currentRect.height

/** Moved elements, biggest first: the biggest mover is the headline element. */
export const byArea = (sources: MovedSource[]) => [...sources].sort((left, right) => areaOf(right) - areaOf(left))

function layoutShiftTitle(main: ElementRef, culprit: ElementRef | undefined): string {
  if (!culprit) return `Layout shift moved ${nameOf(main)}`

  if (culprit.component && culprit.component !== main.component) {
    return `<${culprit.component}> inserted above ${nameOf(main)} shifted the layout`
  }

  const mainComponent = main.component ? ` in <${main.component}>` : ''

  return `${bare(culprit.label)} inserted above ${bare(main.label)}${mainComponent} shifted the layout`
}

function evidenceFor(ranked: MovedSource[]) {
  return {
    elements: ranked.map((source) => new WeakRef(source.node)),
    shifts: ranked.map((source) => ({
      previous: toRect(source.previousRect),
      current: toRect(source.currentRect),
      scrollX,
      scrollY,
    })),
  }
}

/** Reports one shift: the biggest mover, everything else that moved, and what was inserted above it. */
export async function reportShift(
  context: CollectorContext,
  entry: LayoutShiftEntry,
  ranked: MovedSource[],
  culpritElement: Element | undefined,
) {
  const refs = ranked.map((source) => elementRef(source.node))
  const biggest = ranked[0]!

  const [main, culprit] = await Promise.all([
    withElementSnippet(refs[0]!),
    culpritElement ? withElementSnippet(elementRef(culpritElement)) : undefined,
  ])

  context.store.report(
    {
      fingerprint: `layout-shift|${main.selector}`,
      kind: 'layout-shift',
      title: layoutShiftTitle(main, culprit),
      culprit,
      callSite: culprit?.source
        ? { functionName: culprit.component ?? culprit.label, source: culprit.source }
        : undefined,
      value: Number(entry.value.toFixed(4)),
      unit: 'score',
      threshold: context.thresholds['layout-shift'],
      page: routes().routeAt(entry.startTime, navigationIdOf(entry)),
      element: main,
      relatedElements: refs.slice(1),
      at: { start: entry.startTime, end: entry.startTime + 2 },
      details: {
        movedElements: refs.length,
        verticalMovePx: Math.round(biggest.currentRect.y - biggest.previousRect.y),
        atMs: Math.round(entry.startTime),
        ...(culprit ? { cause: 'inserted-above' } : {}),
      },
    },
    evidenceFor(ranked),
  )
}
