import traverse, { type NodePath } from '@babel/traverse'
import type { File, JSXOpeningElement } from '@babel/types'
import MagicString from 'magic-string'
import { isComponentName, type Node, parseModule } from './ast'
import { type Annotated, finish, SOURCE_ATTR, sourceAttributes } from './attributes'
import { componentRegistry, topLevelComponents } from './components'

/** Adds `data-qt-src="file:line:col"` and `data-qt-comp` to every intrinsic JSX element. */
export function annotateJSX(code: string, file: string, sourceId = file): Annotated | null {
  if (!code.includes('<')) return null

  const ast = parseModule(code)
  if (!ast) return null

  const edits = new MagicString(code)
  const tagged = tagElements(ast, edits, file)
  const components = topLevelComponents(ast)

  if (components.length > 0) edits.append(componentRegistry(components, file))
  if (tagged === 0 && components.length === 0) return null

  return finish(edits, sourceId)
}

function tagElements(ast: Node, edits: MagicString, file: string): number {
  let count = 0
  traverse(ast as unknown as File, {
    JSXOpeningElement(path) {
      if (tagElement({ element: path.node, edits, file, component: componentFor(path) })) count++
    },
  })
  return count
}

function componentFor(path: NodePath): string | undefined {
  for (let parent = path.parentPath; parent; parent = parent.parentPath) {
    if (!parent.isFunctionDeclaration() && !parent.isClassDeclaration() && !parent.isVariableDeclarator()) continue
    const identifier = parent.node.id
    if (identifier?.type === 'Identifier' && isComponentName(identifier.name)) return identifier.name
  }
  return undefined
}

interface TagElementOptions {
  element: JSXOpeningElement
  edits: MagicString
  file: string
  component: string | undefined
}

function tagElement({ element, edits, file, component }: TagElementOptions): boolean {
  const name = element.name
  const isIntrinsic = name.type === 'JSXIdentifier' && /^[a-z]/.test(name.name as string)
  if (!isIntrinsic || name.end == null || !element.loc || isTagged(element)) return false

  const { line, column } = element.loc.start

  edits.appendLeft(name.end, sourceAttributes({ file, line, column: column + 1, component }))

  return true
}

function isTagged(element: JSXOpeningElement): boolean {
  return element.attributes.some(
    (attribute) => attribute.type === 'JSXAttribute' && attribute.name.name === SOURCE_ATTR,
  )
}
