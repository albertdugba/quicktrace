import { resolve } from 'node:path'
import quicktrace from '@quicktrace/unplugin/vite'
import react from '@vitejs/plugin-react'
import { defaultClientConditions, defineConfig, type Plugin } from 'vite'

const tool = (process.env.BENCH_TOOL ?? 'quicktrace') as 'quicktrace' | 'reactscan' | 'none'
const port = Number(process.env.BENCH_PORT ?? 5300)

const slowCss: Plugin = {
  name: 'bench-slow-css',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.startsWith('/slow.css')) setTimeout(next, 1500)
      else next()
    })
  },
}

const exposeReactScan: Plugin = {
  name: 'bench-expose-react-scan',
  enforce: 'pre',
  transform(code, id) {
    if (!/react-scan[\\/]dist[\\/]index\.mjs/.test(id)) return
    return `${code}\nglobalThis.__RS_EVENTS__ = () => toolbarEventStore.getState().state.events;\n`
  },
}

export default defineConfig({
  plugins: [
    ...(tool === 'quicktrace' ? [quicktrace()] : []),
    react(),
    slowCss,
    ...(tool === 'reactscan' ? [exposeReactScan] : []),
  ],
  define: { 'import.meta.env.VITE_BENCH_TOOL': JSON.stringify(tool) },
  resolve: { conditions: ['source', ...defaultClientConditions] },
  // Serve react-scan untransformed-by-prebundle so the hook above applies.
  optimizeDeps:
    tool === 'reactscan'
      ? {
          exclude: ['react-scan'],
          include: ['react-scan > bippy', 'react-scan > preact', 'react-scan > @preact/signals'],
        }
      : undefined,
  cacheDir: `node_modules/.vite-${tool}`,
  server: { port, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        blocking: resolve(import.meta.dirname, 'blocking.html'),
        unblocked: resolve(import.meta.dirname, 'unblocked.html'),
      },
    },
  },
})
