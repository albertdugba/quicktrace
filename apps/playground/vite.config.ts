import { crc32, deflateSync } from 'node:zlib'
import quicktrace from '@quicktrace/unplugin/vite'
import { defaultClientConditions, defineConfig, type Plugin } from 'vite'

export default defineConfig({
  plugins: [quicktrace(), slowAssets()],
  // Consume workspace packages from source, so edits hot-reload without a rebuild.
  resolve: { conditions: ['source', ...defaultClientConditions] },
  server: { port: 5199 },
})

/** Serves deliberately bad assets for the demos: a huge PNG and slow CSS. */
function slowAssets(): Plugin {
  let png: Buffer | undefined
  return {
    name: 'playground-slow-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/heavy-hero.png')) {
          png ??= noisePNG(1600, 1000)
          res.setHeader('Content-Type', 'image/png')
          res.setHeader('Cache-Control', 'no-store')
          return void setTimeout(() => res.end(png), 400)
        }
        if (req.url?.startsWith('/blocking.css')) {
          res.setHeader('Content-Type', 'text/css')
          res.setHeader('Cache-Control', 'no-store')
          return void setTimeout(() => res.end('.blocking-marker{color:inherit}'), 700)
        }
        next()
      })
    },
  }
}

/** An incompressible PNG (random noise), so it is genuinely heavy on the wire. */
function noisePNG(width: number, height: number): Buffer {
  const row = width * 3 + 1
  const raw = Buffer.alloc(row * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * row + 1 + x * 3
      const g = (x / width) * 160
      raw[i] = 70 + g + Math.random() * 40
      raw[i + 1] = 60 + Math.random() * 50
      raw[i + 2] = 180 - g / 2 + Math.random() * 40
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
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
