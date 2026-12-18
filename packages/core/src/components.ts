import type { Issue, SourceLocation } from '@quicktrace/protocol'

/** file → [name, startLine, endLine] for each top-level component, written by the bundler plugin. */
type Spans = Record<string, Array<[string, number, number]>>

function spans(): Spans | undefined {
  return (globalThis as { __QT_SPANS__?: Spans }).__QT_SPANS__
}

/** The component whose definition contains this line, if any. */
export function componentAt(file: string, line: number): string | undefined {
  // A Vue SFC is one component, named after its file.
  if (file.endsWith('.vue'))
    return file
      .split('/')
      .pop()!
      .replace(/\.vue$/, '')
      .replace(/(^|[-_])(\w)/g, (_, _separator, letter: string) => letter.toUpperCase())

  const spansByFile = spans()
  if (!spansByFile) return undefined

  const componentSpans =
    spansByFile[file] ??
    Object.entries(spansByFile).find(
      ([candidateFile]) => candidateFile.endsWith(file) || file.endsWith(candidateFile),
    )?.[1]
  // Innermost span wins (a component defined inside another module-level one is rare, but cheap to handle).
  let innermostSpan: [string, number, number] | undefined

  for (const span of componentSpans ?? []) {
    if (
      line >= span[1] &&
      line <= span[2] &&
      (!innermostSpan || span[2] - span[1] < innermostSpan[2] - innermostSpan[1])
    )
      innermostSpan = span
  }

  return innermostSpan?.[0]
}

/**
 * Credit an issue that has no element to a component, from its code locations
 * in order of how directly they point at the cause: the call site, the hottest
 * app functions, the scripts that ran, then the call stack.
 */
export function ownerComponent(issue: Pick<Issue, 'callSite' | 'profile' | 'scripts' | 'stack'>): string | undefined {
  const locations: Array<SourceLocation | undefined> = [
    issue.callSite?.source,
    ...(issue.profile ?? []).filter((frame) => !frame.library).map((frame) => frame.source),
    ...(issue.scripts ?? []).filter((script) => !script.library).map((script) => script.source),
    ...(issue.stack ?? []).filter((frame) => !frame.library).map((frame) => frame.source),
  ]

  for (const location of locations) {
    const name = location && componentAt(location.file, location.line)
    if (name) return name
  }
  // Class components without build annotations (Angular): `Board.arrange` belongs to Board.
  const names = [
    issue.callSite?.functionName,
    ...(issue.profile ?? []).filter((frame) => !frame.library).map((frame) => frame.functionName),
    ...(issue.stack ?? []).filter((frame) => !frame.library).map((frame) => frame.functionName),
  ]

  for (const functionName of names) {
    const componentMethod = functionName && /^_*([A-Z][A-Za-z0-9]*)\.[A-Za-z_$][\w$]*$/.exec(functionName)
    if (componentMethod) return componentMethod[1]
  }

  return undefined
}
