import quicktrace from '@quicktrace/unplugin/vite'
import react from '@vitejs/plugin-react'
import { defaultClientConditions, defineConfig, type Plugin } from 'vite'

/**
 * Fieldhouse: a mock outdoor-goods storefront for trying Quicktrace on an
 * ecommerce app. A tiny mock API with realistic latency stands in for a backend.
 */
export default defineConfig({
  plugins: [quicktrace(), react(), mockBackend()],
  resolve: { conditions: ['source', ...defaultClientConditions] },
  server: { port: 5204 },
})

function mockBackend(): Plugin {
  const later = (delay: number, send: () => void) => void setTimeout(send, delay)
  const json = (res: import('node:http').ServerResponse, body: unknown, delay: number) =>
    later(delay, () => {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(body))
    })

  return {
    name: 'fieldhouse-mock-backend',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? ''
        if (url.startsWith('/api/campaign')) {
          return json(
            res,
            {
              headline: 'Built for the long weekend',
              body: 'Packs, shells and camp kitchens, tested on the trail and backed for life.',
              image: '/images/hero.png',
            },
            1500,
          )
        }
        if (url.startsWith('/api/promo')) {
          return json(res, { text: 'Free shipping on orders over $75 · Members get 15% off this week' }, 1000)
        }
        const reviews = /^\/api\/reviews\/(\d+)/.exec(url)
        if (reviews) return json(res, { productId: Number(reviews[1]) }, 1100)
        if (url.startsWith('/api/orders')) return json(res, { ok: true }, 500)
        // Stands in for a hosted web-font stylesheet on a slow CDN.
        if (url.startsWith('/fonts/storefront.css')) {
          return later(650, () => {
            res.setHeader('Content-Type', 'text/css')
            res.end('/* storefront display face */ h1, h2 { font-feature-settings: "ss01"; }')
          })
        }
        // Product photos come from an image CDN that is slow to first byte.
        if (url.startsWith('/images/')) return later(250, next)
        next()
      })
    },
  }
}
