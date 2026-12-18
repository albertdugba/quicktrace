import { createRequire } from 'node:module'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMcpMiddleware } from '@quicktrace/mcp'
import type { Plugin, ViteDevServer } from 'vite'
import { annotateHTML, annotateJSX, annotateVue } from './annotate'
import { createPageRelay } from './page-relay'
import { isPanelDocument, loopbackAddressOf, PANEL_ID, panelModule, servePanelFrame } from './panel-frame'

const CLIENT_ID = '\0quicktrace:client'
// Imports run before a module's own statements, so the config lives in its own
// module, imported first, to exist before the runtime starts.
const CONFIG_ID = '\0quicktrace:config'
const CLIENT_URL = '/@id/__x00__quicktrace:client'
const JSX_FILE = /\.[jt]sx$/
const MCP_PATH = '/__quicktrace/mcp'

export interface QuicktraceViteOptions {
  /** Set to false to keep the plugin installed but inactive. */
  enabled?: boolean
  /** Tag elements with their source file and component (default true). */
  annotate?: boolean
  /** Load the React adapter. Default: on when react-dom is installed. */
  react?: boolean
  /** Sample CPU stacks via the JS Self-Profiling API (default true, Chromium). */
  profiling?: boolean
  /** Serve MCP tools at `/__quicktrace/mcp` so coding agents can read issues and verify fixes (default true). */
  agent?: boolean
}

const RUNTIME_IDS = new Set(['quicktrace', 'quicktrace/auto', 'quicktrace/panel', '@quicktrace/react'])

function hasDependency(root: string, name: string): boolean {
  try {
    createRequire(join(root, 'package.json')).resolve(name)
    return true
  } catch {
    return false
  }
}

interface ClientFeatures {
  isReactEnabled: boolean
  isAgentEnabled: boolean
}

/** The injected entry. Order matters: the runtime starts first, then framework adapters, all before app code. */
function clientModule({ isReactEnabled, isAgentEnabled }: ClientFeatures): string {
  const lines = [`import ${JSON.stringify(CONFIG_ID)}`, `import 'quicktrace/auto'`]

  if (isReactEnabled) lines.push(`import '@quicktrace/react'`)
  if (isAgentEnabled) {
    lines.push(
      `import { connectAgent } from 'quicktrace'`,
      'if (import.meta.hot && window.__QUICKTRACE__) connectAgent(window.__QUICKTRACE__, import.meta.hot)',
    )
  }

  return `${lines.join('\n')}\n`
}

const configModule = (root: string, serverAddress: string | undefined) =>
  `globalThis.__QUICKTRACE_CONFIG__ = ${JSON.stringify({ root, mode: 'development', serverAddress })}\n`

// Never tag dependencies or Quicktrace's own UI (served from source in this monorepo).
const isUntaggable = (path: string) =>
  /\/node_modules\/|\/quicktrace\/packages\/|@quicktrace/.test(path) || path.startsWith('\0')

/** Source-annotates one module: JSX files, and Vue templates before @vitejs/plugin-vue compiles them. */
function annotateModule(code: string, id: string, root: string) {
  const path = id.split('?')[0]!
  if (isUntaggable(path)) return undefined

  const file = relative(root, path).split('\\').join('/')

  if (path.endsWith('.vue') && !id.includes('?')) return annotateVue(code, file, path)
  if (JSX_FILE.test(path)) return annotateJSX(code, file, path)

  return undefined
}

/**
 * Opts the page into the JS Self-Profiling API, so slow work inside framework
 * event dispatch can be traced to the app's own functions.
 */
function allowProfiling(server: ViteDevServer): void {
  server.middlewares.use((_request, response, next) => {
    // js-profiling-mode is the current spec name; js-profiling keeps older Chromium working.
    response.setHeader('Document-Policy', 'js-profiling, js-profiling-mode=lazy')
    next()
  })
}

/**
 * Dev-only Vite plugin:
 * - injects the Quicktrace runtime before any app code
 * - tags JSX and index.html elements with `data-qt-src` / `data-qt-comp`, so
 *   every issue can name the component and file:line that rendered it
 * - "Open in editor" uses Vite's built-in `/__open-in-editor` endpoint
 * - serves MCP tools that run in the open tab, so agents can verify their fixes
 */
export default function quicktrace(options: QuicktraceViteOptions = {}): Plugin {
  const isEnabled = options.enabled ?? true
  const isAnnotating = isEnabled && (options.annotate ?? true)
  const isAgentEnabled = isEnabled && (options.agent ?? true)
  const isProfiling = isEnabled && options.profiling !== false
  let root = process.cwd()
  let isReactEnabled = false
  let devServer: ViteDevServer | undefined

  return {
    name: 'quicktrace',
    apply: 'serve',
    enforce: 'pre',

    configResolved(config) {
      root = config.root
      isReactEnabled = isEnabled && (options.react ?? hasDependency(root, 'react-dom'))
    },

    configureServer(server) {
      devServer = server
      if (isEnabled) servePanelFrame(server)
      if (isAgentEnabled) serveAgentTools(server)
      if (isProfiling) allowProfiling(server)
    },

    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        // The panel frame shows the panel; the runtime that measures runs in the page around it.
        if (!isEnabled || isPanelDocument(context.path)) return
        return {
          html: isAnnotating ? annotateHTML(html, 'index.html') : html,
          tags: [{ tag: 'script', attrs: { type: 'module', src: CLIENT_URL }, injectTo: 'head-prepend' }],
        }
      },
    },

    async resolveId(source, importer) {
      if (source === CLIENT_ID) return CLIENT_ID
      if (source === PANEL_ID) return PANEL_ID
      if (source === CONFIG_ID && importer === CLIENT_ID) return CONFIG_ID
      // Resolve the runtime from this plugin's own dependencies, so the app
      // doesn't need to install `quicktrace` separately.
      if (RUNTIME_IDS.has(source) && (importer === CLIENT_ID || importer === PANEL_ID)) {
        return this.resolve(source, fileURLToPath(import.meta.url), { skipSelf: true })
      }
    },

    load(id) {
      if (id === CONFIG_ID) return configModule(root, loopbackAddressOf(devServer?.httpServer?.address()))
      if (id === CLIENT_ID) return clientModule({ isReactEnabled, isAgentEnabled })
      if (id === PANEL_ID) return panelModule()
    },

    transform(code, id) {
      if (isAnnotating) return annotateModule(code, id, root)
    },
  }
}

function serveAgentTools(server: ViteDevServer): void {
  const relay = createPageRelay(server.ws)
  server.middlewares.use(MCP_PATH, createMcpMiddleware(relay))
  server.httpServer?.once('listening', () => {
    setTimeout(() => {
      const base = server.resolvedUrls?.local[0]
      if (!base) return

      const url = new URL(MCP_PATH, base).href

      server.config.logger.info(`  ➜  Quicktrace MCP: ${url}  (claude mcp add --transport http quicktrace ${url})`)
    })
  })
}
