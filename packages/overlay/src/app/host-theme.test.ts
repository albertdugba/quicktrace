import { describe, expect, it } from 'vitest'
import { readHostTheme, writeHostTheme } from './host-theme'

function aHost(theme?: string) {
  const attributes = new Map<string, string>(theme ? [['data-theme', theme]] : [])
  return {
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
  } as unknown as Element
}

describe('host theme', () => {
  it('reads a host without a theme as following the system', () => {
    expect(readHostTheme(aHost())).toBe('system')
  })

  it('reads an unknown theme value as following the system', () => {
    expect(readHostTheme(aHost('sepia'))).toBe('system')
  })

  it('round-trips a picked theme through the host', () => {
    const host = aHost()
    writeHostTheme(host, 'light')
    expect(readHostTheme(host)).toBe('light')
  })

  it('hands the theme back to the system by dropping the attribute', () => {
    const host = aHost('dark')
    writeHostTheme(host, 'system')
    expect(host.getAttribute('data-theme')).toBeNull()
  })
})
