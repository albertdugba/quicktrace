import type { ScriptAttribution, SourceLocation } from '@quicktrace/protocol'

/**
 * Maps a position in a served (transformed) module back to the original file
 * using the module's source map. Dev servers like Vite inline the map with
 * `sourcesContent`, so this works in the browser with no server round trip
 * beyond re-fetching the module (cached by the browser).
 */

interface RawMap {
  version: number
  sources: string[]
  sourceRoot?: string
  sourcesContent?: Array<string | null>
  names?: string[]
  mappings: string
}

interface Loaded {
  code: string
  lineStarts: number[]
  map: RawMap | null
}

const SNIPPET_BEFORE = 3
const SNIPPET_AFTER = 3
const cache = new Map<string, Promise<Loaded | null>>()

declare global {
  // Set by the bundler plugin so paths can be shown relative to the project.
  var __QUICKTRACE_CONFIG__: { root?: string; mode?: string } | undefined
}

/** Library name for dependency code, e.g. `/node_modules/.vite/deps/preact.js` → `preact`. */
export function libraryOf(url: string): string | undefined {
  // Vite's pre-bundled deps, in the default cache dir or a custom one (cacheDir).
  const deps = /\/(?:\.vite[^/]*|node_modules\/\.[^/]+)\/deps\/([^/?]+?)(?:\.js)?(?:\?|$)/.exec(url)
  if (deps) return deps[1]!.replace(/_/g, '/').replace(/^(@[^/]+\/[^/]+|[^/]+).*$/, '$1').replace(/\.js$/, '')
  const nm = /\/node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(url)
  return nm?.[1]
}

/**
 * The package a source-mapped file belongs to, for bundled dev servers (Angular,
 * webpack) where everything ships in one chunk URL. Handles pnpm's
 * node_modules/.pnpm/<pkg>@<v>/node_modules/<pkg>/ layout by taking the last one.
 */
export function libraryOfSource(file: string): string | undefined {
  const m = /.*node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(file)
  return m?.[1]
}

export function toProjectPath(path: string): string {
  let p = path.replace(/^\/@fs/, '')
  const root = globalThis.__QUICKTRACE_CONFIG__?.root
  if (root && p.startsWith(root + '/')) p = p.slice(root.length + 1)
  return p.replace(/^\/+/, '')
}

async function load(url: string): Promise<Loaded | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const code = await res.text()
    const lineStarts = [0]
    for (let i = 0; i < code.length; i++) if (code.charCodeAt(i) === 10) lineStarts.push(i + 1)

    let map: RawMap | null = null
    const ref = [...code.matchAll(/\/\/[#@] sourceMappingURL=([^\s'"]+)/g)].pop()?.[1]
    if (ref?.startsWith('data:')) {
      const b64 = ref.slice(ref.indexOf('base64,') + 7)
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
      map = JSON.parse(new TextDecoder().decode(bytes)) as RawMap
    } else if (ref) {
      const mapRes = await fetch(new URL(ref, url))
      if (mapRes.ok) map = (await mapRes.json()) as RawMap
    }
    return { code, lineStarts, map }
  } catch {
    return null
  }
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const B64_INDEX = new Int8Array(128).fill(-1)
for (let i = 0; i < B64.length; i++) B64_INDEX[B64.charCodeAt(i)] = i

type Segment = [genCol: number, source: number, line: number, col: number, name: number]

/** Decodes VLQ mappings up to and including `targetLine`; returns that line's segments. */
function segmentsForLine(mappings: string, targetLine: number): Segment[] {
  let line = 0
  let genCol = 0
  let source = 0
  let origLine = 0
  let origCol = 0
  let name = 0
  let out: Segment[] = []
  let fields: number[] = []
  let value = 0
  let shift = 0

  const endSegment = () => {
    if (!fields.length) return
    genCol += fields[0]!
    if (fields.length >= 4) {
      source += fields[1]!
      origLine += fields[2]!
      origCol += fields[3]!
      if (fields.length >= 5) name += fields[4]!
      if (line === targetLine) out.push([genCol, source, origLine, origCol, fields.length >= 5 ? name : -1])
    }
    fields = []
  }

  for (let i = 0; i < mappings.length; i++) {
    const ch = mappings.charCodeAt(i)
    if (ch === 44 /* , */) {
      endSegment()
    } else if (ch === 59 /* ; */) {
      endSegment()
      if (line === targetLine) return out
      line++
      genCol = 0
      out = []
    } else {
      const digit = B64_INDEX[ch]!
      value += (digit & 31) << shift
      if (digit & 32) {
        shift += 5
      } else {
        fields.push(value & 1 ? -(value >>> 1) : value >>> 1)
        value = 0
        shift = 0
      }
    }
  }
  endSegment()
  return line === targetLine ? out : []
}

function lineOf(lineStarts: number[], pos: number): number {
  let lo = 0
  let hi = lineStarts.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (lineStarts[mid]! <= pos) lo = mid
    else hi = mid - 1
  }
  return lo
}

/** Resolves a character offset in a served module to its original source location. */
export async function resolvePosition(url: string, charPosition: number): Promise<SourceLocation | undefined> {
  if (!url || charPosition < 0) return undefined
  let entry = cache.get(url)
  if (!entry) cache.set(url, (entry = load(url)))
  const loaded = await entry
  if (!loaded) return undefined

  const genLine = lineOf(loaded.lineStarts, charPosition)
  const genCol = charPosition - loaded.lineStarts[genLine]!
  const { map } = loaded

  if (!map) {
    // No map: the served file is the source (plain JS).
    const path = toProjectPath(new URL(url).pathname)
    return withSnippet({ file: path, line: genLine + 1, column: genCol + 1 }, loaded.code)
  }

  const segments = segmentsForLine(map.mappings, genLine)
  let best: Segment | undefined
  for (const seg of segments) {
    if (seg[0] <= genCol) best = seg
    else break
  }
  best ??= segments[0]
  if (!best) return undefined

  const rawSource = (map.sourceRoot ?? '') + map.sources[best[1]]
  // Some tools (Vue's SFC compiler) list sources relative to the project root,
  // not to the module. If the module's own path already ends with it, it is it.
  const modulePath = new URL(url).pathname
  const file = !/^(\.{1,2}\/|\/|[a-z]+:)/i.test(rawSource) && modulePath.endsWith(`/${rawSource}`)
    ? toProjectPath(modulePath)
    : toProjectPath(new URL(rawSource, url).pathname)
  const location: SourceLocation = {
    file,
    line: best[2] + 1,
    column: best[3] + 1,
    functionName: best[4] >= 0 ? map.names?.[best[4]] : undefined,
  }
  const content = map.sourcesContent?.[best[1]]
  return content ? withSnippet(location, content) : location
}

function withSnippet(location: SourceLocation, content: string): SourceLocation {
  const lines = content.split('\n')
  const start = Math.max(1, location.line - SNIPPET_BEFORE)
  const end = Math.min(lines.length, location.line + SNIPPET_AFTER)
  return { ...location, snippet: { startLine: start, lines: lines.slice(start - 1, end) } }
}

/** Adds `library` and, for app code, the original `source` to each script. */
export async function resolveScripts(scripts: ScriptAttribution[], rawURLs: Map<ScriptAttribution, string>) {
  return Promise.all(
    scripts.map(async (s) => {
      const raw = rawURLs.get(s) ?? s.sourceURL
      const library = libraryOf(raw)
      if (library) return { ...s, library }
      // Line/column (newer LoAF) is exact; the character offset is the fallback.
      const source = s.line ? await resolveLineColumn(raw, s.line, s.column ?? 1) : await resolvePosition(raw, s.charPosition)
      // Bundled dev servers: the URL is an app chunk, but the source says whose code it is.
      if (source && OWN_SOURCE.test(source.file)) return { ...s, library: QUICKTRACE_LIBRARY }
      const lib = source && libraryOfSource(source.file)
      if (lib) return { ...s, library: lib }
      return source ? { ...s, source } : s
    }),
  )
}

/** Library label for scripts that turn out to be Quicktrace itself; collectors skip them. */
export const QUICKTRACE_LIBRARY = 'quicktrace'

/** Quicktrace's own sources, once source-mapped (it may be bundled into an app chunk). */
const OWN_SOURCE = /(@quicktrace|quicktrace\/packages|node_modules\/quicktrace\/)/

/** Adds a code snippet to an element's build-plugin source location (JS/TS modules only). */
export async function withElementSnippet<T extends { source?: SourceLocation }>(ref: T): Promise<T> {
  const src = ref.source
  if (!src || src.snippet || !/\.[cm]?[jt]sx?$/.test(src.file)) return ref
  const url = new URL('/' + src.file, location.origin).href
  let entry = cache.get(url)
  if (!entry) cache.set(url, (entry = load(url)))
  const content = (await entry)?.map?.sourcesContent?.[0]
  return content ? { ...ref, source: withSnippet(src, content) } : ref
}

/** Resolves a 1-based line/column in a served module (as in stack traces) to original source. */
export async function resolveLineColumn(url: string, line: number, column: number): Promise<SourceLocation | undefined> {
  let entry = cache.get(url)
  if (!entry) cache.set(url, (entry = load(url)))
  const loaded = await entry
  const start = loaded?.lineStarts[line - 1]
  if (start === undefined) return undefined
  return resolvePosition(url, start + Math.max(0, column - 1))
}
