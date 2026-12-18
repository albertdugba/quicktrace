import { describe, expect, it } from 'vitest'
import { loopbackAddressOf } from './panel-frame'

const bound = (address: string) => ({ address, family: address.includes(':') ? 'IPv6' : 'IPv4', port: 5173 })

describe('loopbackAddressOf', () => {
  it('uses the IPv6 loopback the server is bound to', () => {
    expect(loopbackAddressOf(bound('::1'))).toBe('::1')
  })

  it('uses the IPv4 loopback the server is bound to', () => {
    expect(loopbackAddressOf(bound('127.0.0.1'))).toBe('127.0.0.1')
  })

  it('picks the IPv4 loopback when the server listens on every interface', () => {
    expect(loopbackAddressOf(bound('0.0.0.0'))).toBe('127.0.0.1')
    expect(loopbackAddressOf(bound('::'))).toBe('127.0.0.1')
  })

  it('has no answer for a server bound to a LAN address or a socket path', () => {
    expect(loopbackAddressOf(bound('192.168.1.20'))).toBeUndefined()
    expect(loopbackAddressOf('/tmp/vite.sock')).toBeUndefined()
    expect(loopbackAddressOf(null)).toBeUndefined()
  })
})
