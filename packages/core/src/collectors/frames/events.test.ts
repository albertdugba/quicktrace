import { describe, expect, it } from 'vitest'
import { anEvent } from '../../test-factories'
import { gesture, groupInteractions } from './events'

describe('gesture', () => {
  it('treats every key event as one key press', () => {
    expect(gesture('keydown')).toBe('keypress')
    expect(gesture('keyup')).toBe('keypress')
  })

  it('treats pointer, mouse and click events as one click', () => {
    expect(gesture('pointerdown')).toBe('click')
    expect(gesture('mouseup')).toBe('click')
    expect(gesture('click')).toBe('click')
  })

  it('keeps other events as they are', () => {
    expect(gesture('input')).toBe('input')
  })
})

describe('groupInteractions', () => {
  it('reports one interaction per interactionId', () => {
    const grouped = groupInteractions([anEvent({ interactionId: 1 }), anEvent({ interactionId: 2 })])
    expect(grouped).toHaveLength(2)
  })

  it('names the interaction after the event whose handlers did the work', () => {
    const pointerdown = anEvent({ name: 'pointerdown', processingStart: 0, processingEnd: 2 })
    const click = anEvent({ name: 'click', processingStart: 10, processingEnd: 300 })
    expect(groupInteractions([pointerdown, click])[0]!.entry).toBe(click)
  })

  it('prefers the likelier handler when the work is a tie', () => {
    const pointerup = anEvent({ name: 'pointerup', processingStart: 0, processingEnd: 100 })
    const click = anEvent({ name: 'click', processingStart: 100, processingEnd: 200.5 })
    expect(groupInteractions([pointerup, click])[0]!.entry.name).toBe('click')
  })

  it('spans the earliest start and the longest duration across its events', () => {
    const grouped = groupInteractions([
      anEvent({ name: 'pointerdown', startTime: 5, duration: 120 }),
      anEvent({ name: 'click', startTime: 20, duration: 312 }),
    ])
    expect(grouped[0]).toMatchObject({ start: 5, duration: 312 })
  })
})
