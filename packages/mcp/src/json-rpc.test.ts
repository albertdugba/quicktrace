import { describe, expect, it } from 'vitest'
import { handleMessage } from './json-rpc'
import type { CallPage } from './run-tool'

const answering =
  (text: string): CallPage =>
  async () => ({ text })

const request = (method: string, params?: Record<string, unknown>) => ({ jsonrpc: '2.0', id: 1, method, params })

describe('handleMessage', () => {
  it('agrees on the protocol version the client asked for when it knows it', async () => {
    const response = await handleMessage(request('initialize', { protocolVersion: '2025-03-26' }), {
      callPage: answering(''),
    })
    expect(response?.result).toMatchObject({ protocolVersion: '2025-03-26', capabilities: { tools: {} } })
  })

  it('offers its latest protocol version when the client asks for an unknown one', async () => {
    const response = await handleMessage(request('initialize', { protocolVersion: '1999-01-01' }), {
      callPage: answering(''),
    })
    expect(response?.result).toMatchObject({ protocolVersion: '2025-06-18' })
  })

  it('does not answer notifications', async () => {
    const response = await handleMessage(
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      {
        callPage: answering(''),
      },
    )
    expect(response).toBeNull()
  })

  it('returns the page’s answer to a tool call as text content', async () => {
    const response = await handleMessage(request('tools/call', { name: 'list_issues', arguments: {} }), {
      callPage: answering('2 issues'),
    })
    expect(response?.result).toEqual({ content: [{ type: 'text', text: '2 issues' }], isError: false })
  })

  it('reports an error result when no tab answers', async () => {
    const response = await handleMessage(request('tools/call', { name: 'list_issues' }), {
      callPage: async () => {
        throw new Error('Open the app in a browser')
      },
    })
    expect(response?.result).toEqual({ content: [{ type: 'text', text: 'Open the app in a browser' }], isError: true })
  })

  it('rejects unknown methods', async () => {
    const response = await handleMessage(request('resources/list'), { callPage: answering('') })
    expect(response?.error?.code).toBe(-32601)
  })
})
