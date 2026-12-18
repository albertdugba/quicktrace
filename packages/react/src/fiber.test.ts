import type { Fiber } from 'bippy'
import { describe, expect, it } from 'vitest'
import { changedProps, contextChanged, hasTimings, isStrictMode, selfTime, stateChanged } from './fiber'

// Minimal fiber-shaped objects: only the fields the helpers read.
const fiber = (fields: Record<string, unknown>) =>
  ({
    tag: 0,
    alternate: null,
    child: null,
    sibling: null,
    memoizedProps: {},
    memoizedState: null,
    ...fields,
  }) as unknown as Fiber
const hook = (memoizedState: unknown, queue: unknown, next: unknown = null) => ({ memoizedState, queue, next })

describe('fiber helpers', () => {
  it('computes self time as duration minus direct children', () => {
    const right = fiber({ actualDuration: 3 })
    const left = fiber({ actualDuration: 4, sibling: right })
    const parent = fiber({ actualDuration: 10, child: left })
    expect(selfTime(parent)).toBe(3)
  })

  it('detects timings only when React recorded them', () => {
    expect(hasTimings(fiber({ actualDuration: 1, treeBaseDuration: 1 }))).toBe(true)
    expect(hasTimings(fiber({}))).toBe(false)
  })

  it('counts only state hooks as state changes, not effects or refs', () => {
    const previousEffect = hook({ create: () => {} }, null)
    const nextEffect = hook({ create: () => {} }, null) // new object every render
    const previous = fiber({ memoizedState: hook(1, {}, previousEffect) })
    const same = fiber({ alternate: previous, memoizedState: hook(1, {}, nextEffect) })
    expect(stateChanged(same)).toBe(false)
    const changed = fiber({ alternate: previous, memoizedState: hook(2, {}, nextEffect) })
    expect(stateChanged(changed)).toBe(true)
  })

  it('lists changed props and context', () => {
    const onClick = () => {}
    const previous = fiber({
      memoizedProps: { id: 1, onClick },
      dependencies: { firstContext: { memoizedValue: 'a', next: null } },
    })
    const next = fiber({
      alternate: previous,
      memoizedProps: { id: 1, onClick: () => {} },
      dependencies: { firstContext: { memoizedValue: 'b', next: null } },
    })
    expect(changedProps(next)).toEqual(['onClick'])
    expect(contextChanged(next)).toBe(true)
  })

  it('reads StrictMode from the fiber mode bits', () => {
    expect(isStrictMode(fiber({ mode: 0b001001 }))).toBe(true)
    expect(isStrictMode(fiber({ mode: 0b000001 }))).toBe(false)
  })
})
