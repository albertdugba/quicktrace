import { type RunToolOptions, runTool } from './run-tool'
import { TOOLS } from './tools'

export interface JsonRpcRequest {
  jsonrpc: '2.0'
  id?: string | number | null
  method: string
  params?: Record<string, unknown>
}

export interface JsonRpcResponse {
  jsonrpc: '2.0'
  id: string | number | null
  result?: unknown
  error?: { code: number; message: string }
}

const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05']

const INSTRUCTIONS =
  'Quicktrace measures performance problems in the dev app open in the browser. ' +
  'Use list_issues and get_issue to find what to fix. After editing, call verify_fix, ' +
  'then wait_for_fix_check to confirm the fix with a fresh measurement before calling it done.'

/** Answers one MCP message. Notifications get no answer (null). */
export async function handleMessage(message: unknown, options: RunToolOptions): Promise<JsonRpcResponse | null> {
  if (!isRequest(message)) return failure(null, -32600, 'Invalid request')
  if (message.id === undefined) return null

  const id = message.id

  switch (message.method) {
    case 'initialize':
      return success(id, {
        protocolVersion: negotiate(message.params?.protocolVersion),
        capabilities: { tools: {} },
        serverInfo: { name: 'quicktrace', version: '0.0.0' },
        instructions: INSTRUCTIONS,
      })
    case 'ping':
      return success(id, {})
    case 'tools/list':
      return success(id, { tools: TOOLS })
    case 'tools/call': {
      const name = message.params?.name
      if (typeof name !== 'string') return failure(id, -32602, 'tools/call needs a tool name')
      const args = isRecord(message.params?.arguments) ? message.params.arguments : {}
      const result = await runTool(name, args, options)
      return success(id, { content: [{ type: 'text', text: result.text }], isError: !!result.isError })
    }
    default:
      return failure(id, -32601, `Method not found: ${message.method}`)
  }
}

function negotiate(requested: unknown): string {
  return typeof requested === 'string' && PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0]!
}

function success(id: JsonRpcResponse['id'], result: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, result }
}

function failure(id: JsonRpcResponse['id'], code: number, message: string): JsonRpcResponse {
  return { jsonrpc: '2.0', id, error: { code, message } }
}

function isRequest(value: unknown): value is JsonRpcRequest {
  return isRecord(value) && value.jsonrpc === '2.0' && typeof value.method === 'string'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
