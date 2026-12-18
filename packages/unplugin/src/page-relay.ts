import { randomUUID } from 'node:crypto'
import type { CallPage, PageResult } from '@quicktrace/mcp'

/** The slice of Vite's hot channel the relay needs: clients are stable per socket. */
export interface HotServer<Client> {
  on(event: string, listener: (data: unknown, client: Client) => void): void
}

export interface PageClient {
  send(event: string, payload?: unknown): void
}

export interface Tab {
  page: string
  isVisible: boolean
  activeAt: number
}

const CALL_TIMEOUT_MS = 5000

const NO_TAB = 'No browser tab has the app open with Quicktrace running. Open the dev app in a browser, then try again.'

/** Runs agent tools in the app's open tabs, asking the one the developer used last. */
export function createPageRelay<Client extends PageClient>(hot: HotServer<Client>): { callPage: CallPage } {
  const tabs = new Map<Client, Tab>()
  const pending = new Map<string, (result: PageResult) => void>()

  hot.on('quicktrace:hello', (data, client) => {
    if (isTab(data)) tabs.set(client, data)
  })
  hot.on('quicktrace:result', (data) => {
    if (!isResult(data)) return
    pending.get(data.callId)?.(data)
    pending.delete(data.callId)
  })
  hot.on('vite:client:disconnect', (_data, client) => {
    tabs.delete(client)
  })

  const callPage: CallPage = (tool, args) => {
    const client = pickTab(tabs)
    if (!client) return Promise.reject(new Error(NO_TAB))

    const callId = randomUUID()

    return new Promise<PageResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(callId)
        // A tab that doesn't answer has gone (closed or reloading): ask another next time.
        tabs.delete(client)
        reject(new Error(NO_TAB))
      }, CALL_TIMEOUT_MS)
      pending.set(callId, (result) => {
        clearTimeout(timer)
        resolve(result)
      })
      client.send('quicktrace:call', { callId, tool, args })
    })
  }

  return { callPage }
}

/** The visible tab used most recently, else the most recent of any. */
export function pickTab<Client>(tabs: Map<Client, Tab>): Client | undefined {
  const ranked = [...tabs.entries()].sort(
    ([, left], [, right]) => Number(right.isVisible) - Number(left.isVisible) || right.activeAt - left.activeAt,
  )
  return ranked[0]?.[0]
}

function isTab(data: unknown): data is Tab {
  if (typeof data !== 'object' || data === null) return false
  const tab = data as Partial<Tab>
  return typeof tab.page === 'string' && typeof tab.isVisible === 'boolean' && typeof tab.activeAt === 'number'
}

function isResult(data: unknown): data is PageResult & { callId: string } {
  if (typeof data !== 'object' || data === null) return false
  const result = data as Partial<PageResult & { callId: string }>
  return typeof result.callId === 'string' && typeof result.text === 'string'
}
