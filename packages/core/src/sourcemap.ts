import type { ScriptAttribution, SourceLocation } from '@quicktrace/protocol'
import { isQuicktraceSource, libraryOf, libraryOfSource, toProjectPath } from './sourcemap/source-path'
import { lineOf, type Segment, segmentsForLine } from './sourcemap/vlq'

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
  var __QUICKTRACE_CONFIG__: { root?: string; mode?: string; serverAddress?: string } | undefined
}

export { libraryOf, libraryOfSource, toProjectPath } from './sourcemap/source-path'

/** One fetch per script URL, shared by every lookup. */
function loadCached(url: string): Promise<Loaded | null> {
  let entry = cache.get(url)
  if (!entry) {
    entry = load(url)
    cache.set(url, entry)
  }
  return entry
}

async function load(url: string): Promise<Loaded | null> {
  try {
    const response = await fetch(url)
    if (!response.ok) return null
    const code = await response.text()
    const lineStarts = [0]
    for (let index = 0; index < code.length; index++) if (code.charCodeAt(index) === 10) lineStarts.push(index + 1)

    let map: RawMap | null = null
    const ref = [...code.matchAll(/\/\/[#@] sourceMappingURL=([^\s'"]+)/g)].pop()?.[1]
    if (ref?.startsWith('data:')) {
      const b64 = ref.slice(ref.indexOf('base64,') + 7)
      const bytes = Uint8Array.from(atob(b64), (character) => character.charCodeAt(0))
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

/** Resolves a character offset in a served module to its original source location. */
export async function resolvePosition(url: string, charPosition: number): Promise<SourceLocation | undefined> {
  if (!url || charPosition < 0) return undefined

  const loaded = await loadCached(url)
  if (!loaded) return undefined

  const generatedLine = lineOf(loaded.lineStarts, charPosition)
  const generatedColumn = charPosition - loaded.lineStarts[generatedLine]!
  const { map } = loaded

  if (!map) {
    // No map: the served file is the source (plain JS).
    const path = toProjectPath(new URL(url).pathname)
    return withSnippet({ file: path, line: generatedLine + 1, column: generatedColumn + 1 }, loaded.code)
  }

  const segments = segmentsForLine(map.mappings, generatedLine)
  let best: Segment | undefined

  for (const segment of segments) {
    if (segment[0] <= generatedColumn) best = segment
    else break
  }
  best ??= segments[0]
  if (!best) return undefined

  const rawSource = (map.sourceRoot ?? '') + map.sources[best[1]]
  // Some tools (Vue's SFC compiler) list sources relative to the project root,
  // not to the module. If the module's own path already ends with it, it is it.
  const modulePath = new URL(url).pathname
  const file =
    !/^(\.{1,2}\/|\/|[a-z]+:)/i.test(rawSource) && modulePath.endsWith(`/${rawSource}`)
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
    scripts.map(async (script) => {
      const raw = rawURLs.get(script) ?? script.sourceURL
      const library = libraryOf(raw)
      if (library) return { ...script, library }
      // Line/column (newer LoAF) is exact; the character offset is the fallback.
      const source = script.line
        ? await resolveLineColumn(raw, script.line, script.column ?? 1)
        : await resolvePosition(raw, script.charPosition)
      // Bundled dev servers: the URL is an app chunk, but the source says whose code it is.
      if (source && isQuicktraceSource(source.file)) return { ...script, library: QUICKTRACE_LIBRARY }

      const sourceLibrary = source && libraryOfSource(source.file)
      if (sourceLibrary) return { ...script, library: sourceLibrary }

      return source ? { ...script, source } : script
    }),
  )
}

/** Library label for scripts that turn out to be Quicktrace itself; collectors skip them. */
export const QUICKTRACE_LIBRARY = 'quicktrace'

/** Adds a code snippet to an element's build-plugin source location (JS/TS modules only). */
export async function withElementSnippet<T extends { source?: SourceLocation }>(ref: T): Promise<T> {
  const src = ref.source
  if (!src || src.snippet || !/\.[cm]?[jt]sx?$/.test(src.file)) return ref

  const url = new URL(`/${src.file}`, location.origin).href
  const content = (await loadCached(url))?.map?.sourcesContent?.[0]

  return content ? { ...ref, source: withSnippet(src, content) } : ref
}

/** Resolves a 1-based line/column in a served module (as in stack traces) to original source. */
export async function resolveLineColumn(
  url: string,
  line: number,
  column: number,
): Promise<SourceLocation | undefined> {
  const loaded = await loadCached(url)
  const start = loaded?.lineStarts[line - 1]
  if (start === undefined) return undefined

  return resolvePosition(url, start + Math.max(0, column - 1))
}
