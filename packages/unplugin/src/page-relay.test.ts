import { describe, expect, it } from 'vitest'
import { pickTab, type Tab } from './page-relay'

const tab = (overrides: Partial<Tab>): Tab => ({ page: '/', isVisible: false, activeAt: 0, ...overrides })

describe('pickTab', () => {
  it('asks the visible tab over a more recently active hidden one', () => {
    const tabs = new Map([
      ['hidden', tab({ activeAt: 200 })],
      ['visible', tab({ isVisible: true, activeAt: 100 })],
    ])
    expect(pickTab(tabs)).toBe('visible')
  })

  it('asks the most recently active of several visible tabs', () => {
    const tabs = new Map([
      ['older', tab({ isVisible: true, activeAt: 100 })],
      ['newer', tab({ isVisible: true, activeAt: 200 })],
    ])
    expect(pickTab(tabs)).toBe('newer')
  })

  it('finds no tab when none is open', () => {
    expect(pickTab(new Map())).toBeUndefined()
  })
})
