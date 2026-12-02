import type { Issue } from '@quicktrace/protocol'
import { expect, it } from 'vitest'
import { diagnose } from './diagnose'
import { aHotFrame, anIssue, location } from './test-factories'

const el = {
  selector: 'button.save',
  label: 'button',
  component: 'Form',
  source: location('a/b/c/src/Form.tsx', 4),
} as Issue['element']
const renders = [
  { component: 'Form', count: 1, selfMs: 3, reasons: ['state'], isTrigger: true, source: location('src/Form.tsx', 1) },
  {
    component: 'Row',
    count: 400,
    selfMs: 90,
    reasons: ['parent'],
    compiled: true,
    source: location('x/y/z/src/Row.tsx', 2),
  },
  { component: 'Tiny', count: 1, selfMs: 0.2, reasons: ['parent'] },
]
const profile = [
  aHotFrame({ functionName: 'crunch', totalMs: 80, source: location('src/lib/data.ts', 8) }),
  aHotFrame({ functionName: '(anonymous)', totalMs: 20 }),
  aHotFrame({ functionName: 'lib', library: 'react-dom' }),
]
const phases = [
  {
    name: 'Processing',
    ms: 240,
    parts: [
      { label: 'crunch()', ms: 200, source: location('src/lib/data.ts', 8) },
      { label: 'flush (react-dom)', ms: 20, library: 'react-dom' },
    ],
    unattributedMs: 20,
  },
] as Issue['phases']
const issues: Issue[] = [
  anIssue({
    kind: 'slow-interaction',
    value: 300,
    element: el,
    profile,
    renders,
    phases,
    details: { event: 'click', inputDelay: 10, processing: 240, presentationDelay: 50 },
  }),
  anIssue({
    kind: 'slow-interaction',
    value: 300,
    details: { inputDelay: 10, processing: 40, presentationDelay: 250 },
  }),
  anIssue({
    kind: 'forced-reflow',
    value: 80,
    element: el,
    details: { layoutReads: 1, readVia: 'offsetHeight', avgReadMs: 80 },
  }),
  anIssue({
    kind: 'forced-reflow',
    value: 50,
    profile,
    renders,
    callSite: { functionName: 'arrange', source: location('src/Board.tsx', 13) },
    details: { runningInside: 'react-dom', invoker: 'BUTTON.onclick' },
  }),
  anIssue({
    kind: 'long-frame',
    value: 120,
    profile,
    renders,
    details: { frameDuration: 170, scriptTime: 150, styleAndLayout: 20 },
  }),
  anIssue({ kind: 'long-frame', value: 120, details: { frameDuration: 170, scriptTime: 150 } }),
  ...(['initial', 'mount', 'state'] as const).map((cause) =>
    anIssue({
      kind: 'slow-render',
      value: 95,
      renders,
      callSite: { functionName: 'Form', source: location('src/Form.tsx', 1) },
      details: {
        cause,
        componentsRendered: 401,
        cascading: true,
        priority: 'immediate',
        rerenderedOnlyBecauseParent: 400,
      },
    }),
  ),
  anIssue({ kind: 'slow-render', value: 95, details: { componentsRendered: 3 } }),
  anIssue({
    kind: 'layout-shift',
    unit: 'score',
    element: el,
    details: { verticalMovePx: -30, movedElements: 3, atMs: 400 },
  }),
  anIssue({ kind: 'layout-shift', unit: 'score', details: { verticalMovePx: 30, movedElements: 2, atMs: 400 } }),
  anIssue({
    kind: 'slow-lcp',
    value: 4200,
    element: el,
    resourceURL: 'hero.png',
    details: { ttfb: 300, isImage: true, resourceLoad: 2000 },
  }),
  anIssue({
    kind: 'heavy-resource',
    unit: 'bytes',
    value: 2_900_000,
    element: el,
    resourceURL: 'hero.png',
    details: { loadMs: 900, decodedSize: 2_900_000, transferSize: 1_000_000 },
  }),
  anIssue({
    kind: 'oversized-image',
    unit: 'ratio',
    value: 100,
    element: el,
    details: {
      naturalSize: '2400×1600',
      displayedSize: '240×160',
      devicePixelRatio: 2,
      bytes: 400_000,
      suggestedWidth: 480,
    },
  }),
  anIssue({ kind: 'render-blocking', value: 1200, resourceURL: 'slow.css', details: { bytes: 4096 } }),
]
it('golden', () => {
  expect(JSON.stringify(issues.map(diagnose), null, 1)).toMatchSnapshot()
})
