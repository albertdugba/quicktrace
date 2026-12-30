export const FRAME_PATH = '/__quicktrace/panel'

const LOOPBACK_IPS = new Set(['127.0.0.1', '[::1]'])

interface PageLocation {
  protocol: string
  hostname: string
  port: string
  origin: string
}

const hostForURL = (host: string) => (host.includes(':') ? `[${host}]` : host)

/** The framed panel's URL on the page's other loopback name, or null when there is none. */
export function panelFrameURL(page: PageLocation, serverAddress: string | undefined): string | null {
  const otherHost = page.hostname === 'localhost' ? serverAddress && hostForURL(serverAddress) : null
  const host = LOOPBACK_IPS.has(page.hostname) ? 'localhost' : otherHost
  if (!host) return null

  const port = page.port ? `:${page.port}` : ''

  return `${page.protocol}//${host}${port}${FRAME_PATH}?parent=${encodeURIComponent(page.origin)}`
}
