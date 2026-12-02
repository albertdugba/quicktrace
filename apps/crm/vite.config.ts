import { crc32, deflateSync } from 'node:zlib'
import quicktrace from '@quicktrace/unplugin/vite'
import react from '@vitejs/plugin-react'
import { defaultClientConditions, defineConfig, type Plugin } from 'vite'

/**
 * Relay CRM: a realistic multi-page app for trying Quicktrace on something
 * bigger than a demo. A tiny mock API and image generator stand in for a backend.
 */
export default defineConfig({
  plugins: [quicktrace(), react(), mockBackend()],
  resolve: { conditions: ['source', ...defaultClientConditions] },
  server: { port: 5201 },
})

function mockBackend(): Plugin {
  const images = new Map<string, Buffer>()
  const json = (res: import('node:http').ServerResponse, body: unknown, delay: number) =>
    setTimeout(() => {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(body))
    }, delay)

  return {
    name: 'relay-mock-backend',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? ''
        if (url.startsWith('/api/kpis')) {
          return json(
            res,
            [
              {
                label: 'Pipeline value',
                value: '$4.2M',
                delta: 12.4,
                trend: [3, 4, 3.6, 4.4, 4.1, 4.8, 5.2, 5.1, 5.8],
              },
              {
                label: 'Won this month',
                value: '$612k',
                delta: 8.1,
                trend: [2, 2.4, 2.2, 2.9, 3.1, 2.8, 3.4, 3.9, 4.2],
              },
              { label: 'Win rate', value: '31%', delta: -2.3, trend: [36, 34, 35, 33, 34, 32, 33, 31, 31] },
              { label: 'Avg. sales cycle', value: '38 days', delta: -4.0, trend: [44, 43, 42, 41, 41, 40, 39, 39, 38] },
            ],
            700,
          )
        }
        if (url.startsWith('/api/activity')) return json(res, { ok: true }, 400)
        if (url.startsWith('/fonts.css')) {
          return void setTimeout(() => {
            res.setHeader('Content-Type', 'text/css')
            res.end('/* pretend web font */ body { font-feature-settings: "cv11"; }')
          }, 600)
        }
        const img = /^\/img\/[a-z]+-(\d+)x(\d+)\.png/.exec(url)
        if (img) {
          const key = `${img[1]}x${img[2]}`
          if (!images.has(key)) images.set(key, gradientNoisePNG(Number(img[1]), Number(img[2])))
          res.setHeader('Content-Type', 'image/png')
          res.setHeader('Cache-Control', 'no-store')
          return void setTimeout(() => res.end(images.get(key)), 300)
        }
        next()
      })
    },
  }
}

/** A soft gradient with noise: looks like a photo placeholder and doesn't compress. */
function gradientNoisePNG(width: number, height: number): Buffer {
  const row = width * 3 + 1
  const raw = Buffer.alloc(row * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * row + 1 + x * 3
      const t = x / width
      const n = Math.random() * 36
      raw[i] = 70 + t * 120 + n
      raw[i + 1] = 90 + (y / height) * 60 + n
      raw[i + 2] = 190 - t * 60 + n
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([len, body, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
