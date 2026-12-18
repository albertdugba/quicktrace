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
    const match = /^\s*at (?:(.+?) \()?((?:https?|file):\/\/.+?):(\d+):(\d+)\)?\s*$/.exec(line)
    if (!match) continue
    frames.push({ functionName: match[1] ?? '', url: match[2]!, line: Number(match[3]), column: Number(match[4]) })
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
  const ErrorWithCapture = Error as ErrorConstructor & {
    stackTraceLimit?: number
    captureStackTrace?: (target: object, constructorOpt?: AnyFunction) => void
  }
  const limit = ErrorWithCapture.stackTraceLimit

  ErrorWithCapture.stackTraceLimit = 40
  let stack: string | undefined

  if (below && ErrorWithCapture.captureStackTrace) {
    const holder: { stack?: string } = {}
    ErrorWithCapture.captureStackTrace(holder, below)
    stack = holder.stack
  } else stack = new Error().stack
  ErrorWithCapture.stackTraceLimit = limit

  return parseStack(stack).filter((frame) => !OWN_CODE.test(frame.url))
}

/** A source-mapped file that is Quicktrace itself. */
export const isOwnSource = (file: string) => OWN_CODE.test(file) || DEVTOOLS_CODE.test(file)

/** First frame of app code (not a dependency, not a dev tool). */
export function firstAppFrame(frames: RawFrame[]): RawFrame | undefined {
  return frames.find((frame) => !isIgnoredURL(frame.url) && !libraryOf(frame.url))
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
    frames.map(async (frame): Promise<CodeFrame | null> => {
      const library = libraryOf(frame.url)
      const functionName = cleanFunctionName(frame.functionName)

      if (library) return { functionName, library }

      const source = await resolveLineColumn(frame.url, frame.line, frame.column)
      const name = source?.functionName && !functionName ? source.functionName : functionName
      // Bundled dev servers: classify by where the code really comes from.
      if (source && isOwnSource(source.file)) return null

      const sourceLibrary = source && libraryOfSource(source.file)
      if (sourceLibrary) return { functionName: name, library: sourceLibrary }

      return { functionName: name, source }
    }),
  ).then((list) => list.filter((frame): frame is CodeFrame => frame !== null))
}
