import { describe, expect, it } from 'vitest'
import { aLoAFEntry, aLoAFScript } from './test-factories'
import { createThreadLog, toThreadFrame, wasBusy } from './thread'

const notOwn = () => false

describe('toThreadFrame', () => {
  it('places each script at its offset inside the frame', () => {
    const entry = aLoAFEntry({ startTime: 1000, scripts: [aLoAFScript({ startTime: 1030, duration: 40 })] })

    const [slice] = toThreadFrame(entry, '/board', notOwn).slices

    expect(slice).toMatchObject({ label: 'save()', kind: 'script', offset: 30, duration: 40 })
  })

  it('adds the rendering step that ends the frame', () => {
    const entry = aLoAFEntry({ startTime: 1000, duration: 120, renderStart: 1100 })

    const slices = toThreadFrame(entry, '/', notOwn).slices

    expect(slices).toEqual([{ label: 'Rendering', kind: 'render', offset: 100, duration: 20, forcedLayout: 0 }])
  })

  it('leaves out scripts that belong to Quicktrace itself', () => {
    const own = aLoAFScript({ sourceFunctionName: 'flush' })
    const entry = aLoAFEntry({ scripts: [own, aLoAFScript()] })

    const labels = toThreadFrame(entry, '/', (script) => script === own).slices.map((slice) => slice.label)

    expect(labels).toEqual(['save()'])
  })

  it('keeps the forced layout a script caused', () => {
    const entry = aLoAFEntry({ scripts: [aLoAFScript({ forcedStyleAndLayoutDuration: 55 })] })

    expect(toThreadFrame(entry, '/', notOwn).slices[0]?.forcedLayout).toBe(55)
  })
})

describe('wasBusy', () => {
  it('is false for a frame that only waited, however long it took', () => {
    expect(wasBusy(aLoAFEntry({ duration: 1000, blockingDuration: 0 }))).toBe(false)
  })

  it('is true when a script ran, even under the blocking limit', () => {
    expect(wasBusy(aLoAFEntry({ blockingDuration: 0, scripts: [aLoAFScript()] }))).toBe(true)
  })
})

describe('createThreadLog', () => {
  it('keeps only the most recent frames', () => {
    const log = createThreadLog(2)
    for (const start of [1, 2, 3]) log.add(toThreadFrame(aLoAFEntry({ startTime: start }), '/', notOwn))

    expect(log.list().map((frame) => frame.start)).toEqual([2, 3])
  })

  it('tags every frame an occurrence overlaps with its fingerprint', () => {
    const log = createThreadLog()
    log.add(toThreadFrame(aLoAFEntry({ startTime: 1000, duration: 100 }), '/', notOwn))
    log.add(toThreadFrame(aLoAFEntry({ startTime: 2000, duration: 100 }), '/', notOwn))

    log.tag({ start: 1050, end: 1060 }, '/|reflow')

    expect(log.list().map((frame) => frame.causes)).toEqual([['/|reflow'], []])
  })

  it('tags a frame that arrives after the issue was reported', () => {
    const log = createThreadLog()
    log.tag({ start: 1050, end: 1060 }, '/|reflow')

    log.add(toThreadFrame(aLoAFEntry({ startTime: 1000, duration: 100 }), '/', notOwn))

    expect(log.list()[0]?.causes).toEqual(['/|reflow'])
  })

  it('moves frames to the issue that replaced theirs', () => {
    const log = createThreadLog()
    log.add(toThreadFrame(aLoAFEntry({ startTime: 1000, duration: 100 }), '/', notOwn))
    log.tag({ start: 1050, end: 1060 }, '/|rough')

    log.retag('/|rough', '/|exact')

    expect(log.list()[0]?.causes).toEqual(['/|exact'])
  })

  it('tells subscribers when a frame arrives', () => {
    const log = createThreadLog()
    let calls = 0
    log.subscribe(() => calls++)

    log.add(toThreadFrame(aLoAFEntry(), '/', notOwn))

    expect(calls).toBe(1)
  })
})
