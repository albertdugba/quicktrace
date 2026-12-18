import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleMessage } from './json-rpc'
import type { RunToolOptions } from './run-tool'

const MAX_BODY_BYTES = 1_000_000

/**
 * MCP over Streamable HTTP, without sessions or streaming: every POST carries
 * one message and gets one JSON answer, which every client supports.
 */
export function createMcpMiddleware(options: RunToolOptions) {
  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (!isLocalOrigin(request.headers.origin))
      return send(response, 403, { error: 'Cross-origin requests are not allowed' })

    if (request.method !== 'POST') {
      response.writeHead(405, { Allow: 'POST' }).end()
      return
    }
    let message: unknown

    try {
      message = JSON.parse(await readBody(request))
    } catch {
      return send(response, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
    }
    const reply = await handleMessage(message, options)

    if (!reply) {
      response.writeHead(202).end()
      return
    }
    send(response, 200, reply)
  }
}

/**
 * Browsers send Origin; agents don't. Refusing other sites' origins stops a
 * page the developer visits from driving the tools (DNS rebinding included).
 */
export function isLocalOrigin(origin: string | undefined): boolean {
  if (!origin) return true
  try {
    const host = new URL(origin).hostname
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost')
  } catch {
    return false
  }
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''

    request.setEncoding('utf8')
    request.on('data', (chunk: string) => {
      body += chunk
      if (body.length > MAX_BODY_BYTES) reject(new Error('Body too large'))
    })
    request.on('end', () => resolve(body))
    request.on('error', reject)
  })
}
