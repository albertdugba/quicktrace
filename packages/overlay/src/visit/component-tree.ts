import { formatValue, type Issue, type IssueKind } from '@quicktrace/core'

/** Where an issue sits in the page: its owning components, outermost first, and the element it is about. */
export interface Placement {
  issue?: Issue
  path: string[]
  /** The element the issue is about, when it is not a component's own root. */
  element?: { tag: string; text?: string }
  /** For code with no element or component to hang on: the function or script, `resizeBoxes()`. */
  code?: string
}

export interface TreeNode {
  key: string
  type: 'component' | 'element' | 'code'
  name: string
  /** For elements: the text or file shown after the tag. */
  text?: string
  issues: Issue[]
  children: TreeNode[]
  /** Whether this node or anything under it has an issue. */
  hasIssues: boolean
}

export interface TreeRow {
  node: TreeNode
  depth: number
  isOpen: boolean
}

/** Places into a tree: components nest by ownership, elements hang under the component that rendered them. */
export function buildComponentTree(placements: Placement[]): TreeNode[] {
  const root: TreeNode = { key: '', type: 'component', name: '', issues: [], children: [], hasIssues: false }

  for (const placement of placements) {
    let parent = root
    for (const name of placement.path) parent = childOf(parent, 'component', name)
    const target = targetOf(parent, placement)
    if (placement.issue && !target.issues.includes(placement.issue)) target.issues.push(placement.issue)
  }
  markIssues(root)

  return sortChildren(root.children)
}

function targetOf(parent: TreeNode, placement: Placement): TreeNode {
  if (placement.element) return childOf(parent, 'element', placement.element.tag, placement.element.text)
  if (placement.code) return childOf(parent, 'code', placement.code)
  return parent
}

function childOf(parent: TreeNode, type: TreeNode['type'], name: string, text?: string): TreeNode {
  const key = `${parent.key}/${type}:${name}:${text ?? ''}`
  const existing = parent.children.find((child) => child.key === key)
  if (existing) return existing

  const node: TreeNode = { key, type, name, text, issues: [], children: [], hasIssues: false }

  parent.children.push(node)

  return node
}

function markIssues(node: TreeNode): boolean {
  const below = node.children.map(markIssues).some(Boolean)
  node.hasIssues = node.issues.length > 0 || below
  return node.hasIssues
}

// Branches with problems first, in the order the page renders them; quiet branches after.
function sortChildren(nodes: TreeNode[]): TreeNode[] {
  for (const node of nodes) node.children = sortChildren(node.children)
  return [...nodes].sort((left, right) => Number(right.hasIssues) - Number(left.hasIssues))
}

/** The rows to draw: quiet branches start closed, branches with problems start open, `toggled` flips either. */
export function visibleRows(nodes: TreeNode[], toggled: Set<string>, depth = 0): TreeRow[] {
  return nodes.flatMap((node) => {
    const isOpen = node.children.length > 0 && node.hasIssues !== toggled.has(node.key)
    const row = { node, depth, isOpen }
    return isOpen ? [row, ...visibleRows(node.children, toggled, depth + 1)] : [row]
  })
}

const KIND_WORDS: Record<IssueKind, (issue: Issue) => string> = {
  'render-blocking': () => 'blocks paint',
  'layout-shift': () => 'pushes page',
  'oversized-image': (issue) => `${Math.round(issue.value)}× too big`,
  'heavy-resource': (issue) => `${formatValue(issue.value, issue.unit)} file`,
  'slow-interaction': (issue) => (String(issue.details.event ?? '').startsWith('key') ? 'slow typing' : 'slow click'),
  'forced-reflow': () => 'layout thrashing',
  'long-frame': () => 'long task',
  'slow-render': () => 'slow render',
  'slow-lcp': () => 'slow to appear',
}

interface Badge {
  text: string
  severity: Issue['severity']
}

/** The badge for a node: its worst issue in a few plain words, plus how many more there are. */
export function badgeFor(issues: Issue[]): Badge | undefined {
  const worst = [...issues].sort(
    (left, right) => Number(right.severity === 'poor') - Number(left.severity === 'poor'),
  )[0]
  if (!worst) return undefined

  const more = issues.length > 1 ? ` +${issues.length - 1}` : ''

  return { text: `${KIND_WORDS[worst.kind](worst)}${more}`, severity: worst.severity }
}
