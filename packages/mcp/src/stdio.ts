#!/usr/bin/env node
import { createInterface } from 'node:readline'

/**
 * `quicktrace-mcp [url]`: for agents that only speak MCP over stdio. Forwards
 * each line to the dev server's endpoint and prints the answer.
 */
const url = process.argv[2] ?? process.env.QUICKTRACE_MCP_URL ?? 'http://localhost:5173/__quicktrace/mcp'

const lines = createInterface({ input: process.stdin })
lines.on('line', (line) => {
  if (line.trim()) void forward(line)
})

async function forward(line: string): Promise<void> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: line,
    })
    if (response.status === 202) return
    process.stdout.write(`${(await response.text()).trim()}\n`)
  } catch (error) {
    const id = requestId(line)
    if (id === undefined) return
    const message = `Can't reach the Quicktrace dev server at ${url} (${String(error)}). Is \`vite dev\` running?`
    process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32000, message } })}\n`)
  }
}

function requestId(line: string): string | number | null | undefined {
  try {
    const parsed: unknown = JSON.parse(line)
    if (typeof parsed !== 'object' || parsed === null || !('id' in parsed)) return undefined
    const id = (parsed as { id: unknown }).id
    return typeof id === 'string' || typeof id === 'number' ? id : null
  } catch {
    return null
  }
}
