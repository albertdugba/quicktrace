import type { Issue, SourceLocation } from '@quicktrace/protocol'

/** file → [name, startLine, endLine] for each top-level component, written by the bundler plugin. */
type Spans = Record<string, Array<[string, number, number]>>

function spans(): Spans | undefined {
  return (globalThis as { __QT_SPANS__?: Spans }).__QT_SPANS__
}

/** The component whose definition contains this line, if any. */
export function componentAt(file: string, line: number): string | undefined {
  // A Vue SFC is one component, named after its file.
  if (file.endsWith('.vue')) return file.split('/').pop()!.replace(/\.vue$/, '').replace(/(^|[-_])(\w)/g, (_, __, c: string) => c.toUpperCase())
  const all = spans()
  if (!all) return undefined
  const list = all[file] ?? Object.entries(all).find(([f]) => f.endsWith(file) || file.endsWith(f))?.[1]
  // Innermost span wins (a component defined inside another module-level one is rare, but cheap to handle).
  let best: [string, number, number] | undefined
  for (const s of list ?? []) if (line >= s[1] && line <= s[2] && (!best || s[2] - s[1] < best[2] - best[1])) best = s
  return best?.[0]
}

/**
 * Credit an issue that has no element to a component, from its code locations
 * in order of how directly they point at the cause: the call site, the hottest
 * app functions, the scripts that ran, then the call stack.
 */
export function ownerComponent(issue: Pick<Issue, 'callSite' | 'profile' | 'scripts' | 'stack'>): string | undefined {
  const locations: Array<SourceLocation | undefined> = [
    issue.callSite?.source,
    ...(issue.profile ?? []).filter((p) => !p.library).map((p) => p.source),
    ...(issue.scripts ?? []).filter((s) => !s.library).map((s) => s.source),
    ...(issue.stack ?? []).filter((f) => !f.library).map((f) => f.source),
  ]
  for (const loc of locations) {
    const name = loc && componentAt(loc.file, loc.line)
    if (name) return name
  }
  // Class components without build annotations (Angular): `Board.arrange` belongs to Board.
  const names = [issue.callSite?.functionName, ...(issue.profile ?? []).filter((p) => !p.library).map((p) => p.functionName), ...(issue.stack ?? []).filter((f) => !f.library).map((f) => f.functionName)]
  for (const n of names) {
    const m = n && /^_*([A-Z][A-Za-z0-9]*)\.[A-Za-z_$][\w$]*$/.exec(n)
    if (m) return m[1]
  }
  return undefined
}
