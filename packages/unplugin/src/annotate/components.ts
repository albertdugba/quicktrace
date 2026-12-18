import { idName, isComponentName, type Node } from './ast'

/** A top-level component: its name and the lines it spans. */
export type ComponentSpan = [name: string, startLine: number, endLine: number]

/** Function, class and `const X = …` components declared at the module's top level, exported or not. */
export function topLevelComponents(ast: Node): ComponentSpan[] {
  const body = ((ast.program as Node | undefined)?.body as Node[]) ?? []
  return body.flatMap((statement) => componentsIn(declarationOf(statement)))
}

function declarationOf(statement: Node): Node | null {
  const isExport = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
  return isExport ? (statement.declaration as Node | null) : statement
}

function componentsIn(declaration: Node | null): ComponentSpan[] {
  if (!declaration) return []

  const name = idName(declaration)
  const isFunctionOrClass = declaration.type === 'FunctionDeclaration' || declaration.type === 'ClassDeclaration'
  if (isFunctionOrClass && isComponentName(name)) return [spanOf(name, declaration)]
  if (declaration.type !== 'VariableDeclaration') return []

  return ((declaration.declarations as Node[]) ?? []).flatMap((declarator) => {
    const init = declarator.init as Node | null
    const declaredName = idName(declarator)
    const isComponent = isComponentName(declaredName) && !!init && /Function|Arrow|Call/.test(init.type)

    return isComponent ? [spanOf(declaredName, declarator)] : []
  })
}

const spanOf = (name: string, node: Node): ComponentSpan => [name, node.loc!.start.line, node.loc!.end.line]

/**
 * Code appended to the module that registers its components at runtime: line spans
 * per file (so a timer callback or helper is credited to the component it lives in),
 * and each component object → its definition (so adapters can tell app from library).
 */
export function componentRegistry(components: ComponentSpan[], file: string): string {
  const fileKey = JSON.stringify(file)
  const spans = JSON.stringify(components)
  const entries = components
    .map(([name, line]) => `[typeof ${name} !== 'undefined' ? ${name} : null, ${JSON.stringify(name)}, ${line}]`)
    .join(', ')

  return [
    `\n;((globalThis.__QT_SPANS__ ??= {})[${fileKey}] = ${spans});\n`,
    `\n;(() => { const r = (globalThis.__QT_COMPONENTS__ ??= new WeakMap()); for (const [c, n, l] of [${entries}]) if (c && (typeof c === 'function' || typeof c === 'object')) r.set(c, { name: n, file: ${fileKey}, line: l }) })();\n`,
  ].join('')
}
