import { describe, expect, it } from 'vitest'
import { actionForKey, withKey } from './issue-keys'

const press = (key: string, overrides = {}) => ({
  key,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  isTyping: false,
  ...overrides,
})

describe('actionForKey', () => {
  it('maps a letter to its action whatever its case', () => {
    expect(actionForKey(press('f'))).toBe('check')
    expect(actionForKey(press('A'))).toBe('ask')
  })

  it('stays out of the way while typing or with a modifier held', () => {
    expect(actionForKey(press('a', { isTyping: true }))).toBeUndefined()
    expect(actionForKey(press('a', { metaKey: true }))).toBeUndefined()
    expect(actionForKey(press('c', { ctrlKey: true }))).toBeUndefined()
  })

  it('ignores keys with no action', () => {
    expect(actionForKey(press('x'))).toBeUndefined()
    expect(actionForKey(press('Enter'))).toBeUndefined()
  })
})

describe('withKey', () => {
  it('puts the key after the tip, as the panel does elsewhere', () => {
    expect(withKey('Show on page', 'show')).toBe('Show on page  S')
  })
})
