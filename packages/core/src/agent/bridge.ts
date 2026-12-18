import type { Quicktrace } from '../index'
import { runAgentTool } from './tools'

/** The slice of Vite's `import.meta.hot` the bridge uses. */
export interface HotChannel {
  send(event: string, data?: unknown): void
  on(event: string, callback: (data: unknown) => void): void
}

interface ToolCall {
  callId: string
  tool: string
  args: Record<string, unknown>
}

/**
 * Lets the dev server run agent tools in this page. The page announces itself
 * when it is shown or focused, so the server asks the tab the developer is
 * looking at.
 */
export function connectAgent(qt: Quicktrace, hot: HotChannel): void {
  const announce = () => {
    hot.send('quicktrace:hello', {
      page: qt.routes.current(),
      isVisible: document.visibilityState === 'visible',
      activeAt: Date.now(),
    })
  }

  hot.on('quicktrace:call', (data) => {
    if (!isToolCall(data)) return

    qt.agent.record(data.tool)
    let result: ReturnType<typeof runAgentTool>

    try {
      result = runAgentTool(qt, data.tool, data.args)
    } catch (error) {
      result = { text: `Quicktrace failed to run ${data.tool}: ${String(error)}`, isError: true }
    }
    hot.send('quicktrace:result', { callId: data.callId, ...result })
  })
  // After a dev server restart the socket reconnects and the server has forgotten this tab.
  hot.on('vite:ws:connect', announce)

  announce()
  document.addEventListener('visibilitychange', announce)
  addEventListener('focus', announce)
}

function isToolCall(data: unknown): data is ToolCall {
  if (typeof data !== 'object' || data === null) return false
  const call = data as Partial<ToolCall>
  return typeof call.callId === 'string' && typeof call.tool === 'string' && typeof call.args === 'object'
}
