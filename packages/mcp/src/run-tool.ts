/** What the page answers for one tool call. */
export interface PageResult {
  text: string
  isError?: boolean
  isSettled?: boolean
}

/** Runs a tool in the developer's open tab. Rejects when no tab answers. */
export type CallPage = (tool: string, args: Record<string, unknown>) => Promise<PageResult>

export interface RunToolOptions {
  callPage: CallPage
  sleep?: (delay: number) => Promise<void>
  now?: () => number
}

const DEFAULT_WAIT_S = 60
const MAX_WAIT_S = 300
const POLL_MS = 1000

/** Runs one MCP tool. Waiting happens here, so it survives the page reloading under it. */
export async function runTool(tool: string, args: Record<string, unknown>, options: RunToolOptions) {
  if (tool !== 'wait_for_fix_check') return callOrExplain(options.callPage, tool, args)
  return waitForFixCheck(args, options)
}

async function waitForFixCheck(args: Record<string, unknown>, options: RunToolOptions): Promise<PageResult> {
  const sleep = options.sleep ?? ((delay) => new Promise((resolve) => setTimeout(resolve, delay)))
  const now = options.now ?? Date.now
  const requested = typeof args.timeoutSeconds === 'number' ? args.timeoutSeconds : DEFAULT_WAIT_S
  const deadline = now() + Math.min(MAX_WAIT_S, Math.max(1, requested)) * 1000

  let latest: PageResult = { text: 'No open tab answered.', isError: true }

  while (true) {
    // A missing tab is usually one reloading after the edit: keep waiting for it.
    latest = await options.callPage('get_fix_check', { id: args.id }).catch(() => latest)
    if (latest.isSettled || (latest.isError && latest.text.startsWith('No fix check'))) return latest
    if (now() >= deadline) break
    await sleep(POLL_MS)
  }
  if (latest.isError) return latest

  return { text: `${latest.text}\nStill waiting after the timeout; call wait_for_fix_check again to keep waiting.` }
}

async function callOrExplain(callPage: CallPage, tool: string, args: Record<string, unknown>): Promise<PageResult> {
  try {
    return await callPage(tool, args)
  } catch (error) {
    return { text: error instanceof Error ? error.message : String(error), isError: true }
  }
}
