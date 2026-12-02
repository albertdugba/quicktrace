import type { CodeFrame } from '@quicktrace/protocol'
import { libraryOf, libraryOfSource, resolveLineColumn } from './sourcemap'

/** Quicktrace's own code: never blamed. */
export const OWN_CODE =
  /(@quicktrace|quicktrace\/packages|node_modules\/quicktrace|\.vite\/deps\/@?quicktrace|quicktrace:client)/
/** Other dev tools sharing the page (also never blamed). */
export const DEVTOOLS_CODE = /(react-scan|bippy|@vite\/client|@react-refresh|react-devtools|\/__vite)/

export interface RawFrame {
  functionName: string
  url: string
  line: number
  column: number
}

export function isIgnoredURL(url: string): boolean {
  return OWN_CODE.test(url) || DEVTOOLS_CODE.test(url)
}

/** Parses a V8 `Error().stack` string. Other engines return []. */
export function parseStack(stack: string | undefined): RawFrame[] {
  if (!stack) return []
  const frames: RawFrame[] = []
  for (const line of stack.split('\n')) {
    const m = /^\s*at (?:(.+?) \()?((?:https?|file):\/\/.+?):(\d+):(\d+)\)?\s*$/.exec(line)
    if (!m) continue
    frames.push({ functionName: m[1] ?? '', url: m[2]!, line: Number(m[3]), column: Number(m[4]) })
  }
  return frames
}

/** Any function: stack capture only needs its identity. */
export type AnyFunction = (...args: never[]) => unknown

/**
 * Captures the current call stack, excluding Quicktrace's own frames. Pass the
 * outermost Quicktrace function (a layout-read wrapper) as `below`: the stack
 * then starts at its caller, which works even when Quicktrace is bundled into
 * the same chunk as the app and can't be told apart by URL.
 */
export function captureStack(below?: AnyFunction): RawFrame[] {
  // V8-only knobs; harmless elsewhere.
  const E = Error as ErrorConstructor & {
    stackTraceLimit?: number
    captureStackTrace?: (target: object, fn?: AnyFunction) => void
  }
  const limit = E.stackTraceLimit
  E.stackTraceLimit = 40
  let stack: string | undefined
  if (below && E.captureStackTrace) {
    const holder: { stack?: string } = {}
    E.captureStackTrace(holder, below)
    stack = holder.stack
  } else stack = new Error().stack
  E.stackTraceLimit = limit
  return parseStack(stack).filter((f) => !OWN_CODE.test(f.url))
}

/** A source-mapped file that is Quicktrace itself. */
export const isOwnSource = (file: string) => OWN_CODE.test(file) || DEVTOOLS_CODE.test(file)

/** First frame of app code (not a dependency, not a dev tool). */
export function firstAppFrame(frames: RawFrame[]): RawFrame | undefined {
  return frames.find((f) => !isIgnoredURL(f.url) && !libraryOf(f.url))
}

export function cleanFunctionName(name: string): string {
  return name
    .replace(/^(Object|Module|HTMLElement|HTMLButtonElement|Window)\./, '')
    .replace(/^async /, '')
    .replace(/^_+([A-Z]\w*\.)/, '$1') // `_Board.arrange` (esbuild-renamed class) → `Board.arrange`
}

/** Resolves raw frames to original sources; dependency frames are labelled, not resolved. */
export async function resolveFrames(frames: RawFrame[]): Promise<CodeFrame[]> {
  return Promise.all(
    frames.map(async (f): Promise<CodeFrame | null> => {
      const library = libraryOf(f.url)
      const functionName = cleanFunctionName(f.functionName)
      if (library) return { functionName, library }
      const source = await resolveLineColumn(f.url, f.line, f.column)
      const name = source?.functionName && !functionName ? source.functionName : functionName
      // Bundled dev servers: classify by where the code really comes from.
      if (source && isOwnSource(source.file)) return null
      const lib = source && libraryOfSource(source.file)
      if (lib) return { functionName: name, library: lib }
      return { functionName: name, source }
    }),
  ).then((list) => list.filter((f): f is CodeFrame => f !== null))
}
