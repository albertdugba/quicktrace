import { parse } from '@babel/parser'

export type Node = {
  type: string
  start?: number | null
  end?: number | null
  /** Babel's own name for a node's source span. */
  loc?: { start: { line: number; column: number }; end: { line: number; column: number } } | null
  [key: string]: unknown
}

export const isComponentName = (name: unknown): name is string => typeof name === 'string' && /^[A-Z]/.test(name)

export const idName = (node: Node | null | undefined): unknown => (node?.id as Node | null | undefined)?.name

/** Parses TS/JSX leniently; undefined when the code can't be parsed at all. */
export function parseModule(code: string): Node | undefined {
  try {
    return parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript', 'decorators-legacy'],
      errorRecovery: true,
    }) as unknown as Node
  } catch {
    return undefined
  }
}
