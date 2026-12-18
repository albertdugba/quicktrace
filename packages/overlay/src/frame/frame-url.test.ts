import { describe, expect, it } from 'vitest'
import { panelFrameURL } from './frame-url'

const page = (hostname: string, port = '5204') => ({
  protocol: 'http:',
  hostname,
  port,
  origin: port ? `http://${hostname}:${port}` : `http://${hostname}`,
})

describe('panelFrameURL', () => {
  it('serves the panel from the IPv6 loopback when the page is on localhost', () => {
    expect(panelFrameURL(page('localhost'), '::1')).toBe(
      'http://[::1]:5204/__quicktrace/panel?parent=http%3A%2F%2Flocalhost%3A5204',
    )
  })

  it('serves the panel from localhost when the page is on a loopback IP', () => {
    expect(panelFrameURL(page('127.0.0.1'), '127.0.0.1')).toMatch(/^http:\/\/localhost:5204\/__quicktrace\/panel\?/)
  })

  it('gives up when the server address is unknown', () => {
    expect(panelFrameURL(page('localhost'), undefined)).toBeNull()
  })

  it('gives up on a LAN or custom host, which has no second name', () => {
    expect(panelFrameURL(page('192.168.1.20'), '0.0.0.0')).toBeNull()
  })

  it('leaves out the port when the page has none', () => {
    expect(panelFrameURL(page('127.0.0.1', ''), '127.0.0.1')).toBe(
      'http://localhost/__quicktrace/panel?parent=http%3A%2F%2F127.0.0.1',
    )
  })
})
