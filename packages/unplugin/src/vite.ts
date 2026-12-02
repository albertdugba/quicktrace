import { createRequire } from 'node:module'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { annotateHTML, annotateJSX, annotateVue } from './annotate'

const CLIENT_ID = '\0quicktrace:client'
// Imports run before a module's own statements, so the config lives in its own
// module, imported first, to exist before the runtime starts.
const CONFIG_ID = '\0quicktrace:config'
const CLIENT_URL = '/@id/__x00__quicktrace:client'
const JSX_FILE = /\.[jt]sx$/

export interface QuicktraceViteOptions {
  /** Set to false to keep the plugin installed but inactive. */
  enabled?: boolean
  /** Tag elements with their source file and component (default true). */
  annotate?: boolean
  /** Load the React adapter. Default: on when react-dom is installed. */
  react?: boolean
  /** Sample CPU stacks via the JS Self-Profiling API (default true, Chromium). */
  profiling?: boolean
}

const RUNTIME_IDS = new Set(['quicktrace/auto', '@quicktrace/react'])

function hasDependency(root: string, name: string): boolean {
  try {
    createRequire(join(root, 'package.json')).resolve(name)
    return true
  } catch {
    return false
  }
}

/**
 * Dev-only Vite plugin:
 * - injects the Quicktrace runtime before any app code
 * - tags JSX and index.html elements with `data-qt-src` / `data-qt-comp`, so
 *   every issue can name the component and file:line that rendered it
 * - "Open in editor" uses Vite's built-in `/__open-in-editor` endpoint
 */
export default function quicktrace(options: QuicktraceViteOptions = {}): Plugin {
  const enabled = options.enabled ?? true
  const annotate = enabled && (options.annotate ?? true)
  let root = process.cwd()
  let react = false

  return {
    name: 'quicktrace',
    apply: 'serve',
    enforce: 'pre',

    configResolved(config) {
      root = config.root
      react = enabled && (options.react ?? hasDependency(root, 'react-dom'))
    },

    configureServer(server) {
      if (!enabled || options.profiling === false) return
      // Opts the page into the JS Self-Profiling API, so slow work inside
      // framework event dispatch can be traced to the app's own functions.
      server.middlewares.use((_req, res, next) => {
        // js-profiling-mode is the current spec name; js-profiling keeps older Chromium working.
        res.setHeader('Document-Policy', 'js-profiling, js-profiling-mode=lazy')
        next()
      })
    },

    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!enabled) return
        return {
          html: annotate ? annotateHTML(html, 'index.html') : html,
          tags: [{ tag: 'script', attrs: { type: 'module', src: CLIENT_URL }, injectTo: 'head-prepend' }],
        }
      },
    },

    async resolveId(source, importer) {
      if (source === CLIENT_ID) return CLIENT_ID
      if (source === CONFIG_ID && importer === CLIENT_ID) return CONFIG_ID
      // Resolve the runtime from this plugin's own dependencies, so the app
      // doesn't need to install `quicktrace` separately.
      if (RUNTIME_IDS.has(source) && importer === CLIENT_ID) {
        return this.resolve(source, fileURLToPath(import.meta.url), { skipSelf: true })
      }
    },

    load(id) {
      if (id === CONFIG_ID)
        return `globalThis.__QUICKTRACE_CONFIG__ = ${JSON.stringify({ root, mode: 'development' })}\n`
      if (id === CLIENT_ID) {
        // Order matters: the runtime starts first, then framework adapters, all before app code.
        return [
          `import ${JSON.stringify(CONFIG_ID)}`,
          `import 'quicktrace/auto'`,
          react ? `import '@quicktrace/react'` : '',
          '',
        ].join('\n')
      }
    },

    transform(code, id) {
      if (!annotate) return
      const path = id.split('?')[0]!
      // Never tag dependencies or Quicktrace's own UI (served from source in this monorepo).
      if (/\/node_modules\/|\/quicktrace\/packages\/|@quicktrace/.test(path) || path.startsWith('\0')) return
      const file = relative(root, path).split('\\').join('/')
      // Vue SFCs: tag the template before @vitejs/plugin-vue compiles it (this plugin runs first).
      if (path.endsWith('.vue') && !id.includes('?')) return annotateVue(code, file, path)
      if (!JSX_FILE.test(path)) return
      return annotateJSX(code, file, path)
    },
  }
}
