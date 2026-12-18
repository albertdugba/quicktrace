import type { AddressInfo } from 'node:net'
import type { ViteDevServer } from 'vite'

export const PANEL_ID = '\0quicktrace:panel'
const PANEL_URL = '/@id/__x00__quicktrace:panel'
export const PANEL_PATH = '/__quicktrace/panel'

export const panelModule = () => `import 'quicktrace/panel'\n`

const PANEL_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Quicktrace</title>
    <style>html, body { margin: 0; height: 100%; background: transparent; overflow: hidden; }</style>
    <script type="module" src="${PANEL_URL}"></script>
  </head>
  <body></body>
</html>
`

const WILDCARD_HOSTS: Record<string, string> = { '::': '127.0.0.1', '0.0.0.0': '127.0.0.1' }
const LOOPBACK_HOSTS = new Set(['::1', '127.0.0.1'])

/**
 * The loopback address the dev server answers on, which the page uses as the
 * panel frame's host: a different site from `localhost`, so the browser gives
 * the frame its own main thread. Undefined when the server isn't on loopback.
 */
export function loopbackAddressOf(address: AddressInfo | string | null | undefined): string | undefined {
  if (!address || typeof address === 'string') return undefined
  if (LOOPBACK_HOSTS.has(address.address)) return address.address
  return WILDCARD_HOSTS[address.address]
}

/**
 * Serves the document the page frames to show its panel off the page's main
 * thread. It goes through Vite's HTML pipeline like any page, because
 * framework plugins (React Fast Refresh) need their preamble before the
 * overlay's own JSX modules run.
 */
export function servePanelFrame(server: ViteDevServer): void {
  server.middlewares.use(PANEL_PATH, async (request, response, next) => {
    try {
      const html = await server.transformIndexHtml(request.originalUrl ?? PANEL_PATH, PANEL_HTML)
      response.setHeader('Content-Type', 'text/html; charset=utf-8')
      response.setHeader('Cache-Control', 'no-store')
      response.end(html)
    } catch (error) {
      next(error)
    }
  })
}

/** Whether Vite is transforming the panel frame's own document rather than the app's. */
export const isPanelDocument = (path: string) => path.startsWith(PANEL_PATH)
