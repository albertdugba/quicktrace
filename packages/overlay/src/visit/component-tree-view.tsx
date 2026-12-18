/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { useMemo, useState } from 'preact/hooks'
import type { PanelProps } from '../panel/types'
import { placementsFor } from './component-placements'
import { badgeFor, buildComponentTree, type TreeNode, type TreeRow, visibleRows } from './component-tree'

type Props = PanelProps & { onKey: (event: KeyboardEvent) => void }

/** The page as a component tree, React DevTools style: each node says in a few words what is wrong with it. */
export function ComponentTreeView(props: Props) {
  const [toggled, setToggled] = useState<Set<string>>(new Set())
  const tree = useMemo(
    () => buildComponentTree(placementsFor(props.issues, { elementsFor: props.elementsFor }, document)),
    [props.issues, props.elementsFor],
  )
  const toggle = (key: string) => {
    const next = new Set(toggled)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setToggled(next)
  }

  return (
    <div class="qt-ctree" role="tree" tabIndex={0} onKeyDown={props.onKey} onMouseLeave={() => props.onHover(null)}>
      {visibleRows(tree, toggled).map((row) => (
        <Row key={row.node.key} {...props} row={row} onToggle={() => toggle(row.node.key)} />
      ))}
      <div class="qt-ctree-legend">
        <span>
          <i class="poor" />
          Hurts users
        </span>
        <span>
          <i class="needs-improvement" />
          Worth a look
        </span>
        <span>
          <i class="checking" />
          Checking a fix
        </span>
      </div>
    </div>
  )
}

type RowProps = Props & { row: TreeRow; onToggle: () => void }

function Row(props: RowProps) {
  const { node, depth, isOpen } = props.row
  const worst = worstOf(node.issues)
  const isSelected = !!props.selected && node.issues.some((issue) => issue.id === props.selected!.id)
  const isChecking = node.issues.some((issue) =>
    props.fixChecks.some((check) => check.id === issue.id && check.status === 'waiting'),
  )
  const classes = ['qt-cnode', isSelected && 'sel', !node.hasIssues && 'quiet'].filter(Boolean).join(' ')

  return (
    <div
      role="treeitem"
      aria-selected={isSelected}
      aria-expanded={node.children.length ? isOpen : undefined}
      tabIndex={-1}
      class={classes}
      style={{ paddingLeft: `${8 + depth * 16}px` }}
      onClick={() => (worst ? props.onSelect(worst) : props.onToggle())}
      onKeyDown={(event) => event.key === 'Enter' && (worst ? props.onSelect(worst) : props.onToggle())}
      onMouseEnter={() => props.onHover(worst ?? null)}
    >
      <button
        type="button"
        class="caret"
        tabIndex={-1}
        aria-label={isOpen ? 'Collapse' : 'Expand'}
        disabled={!node.children.length}
        onClick={(event) => {
          event.stopPropagation()
          props.onToggle()
        }}
      >
        {node.children.length > 0 && (isOpen ? '▼' : '▶')}
      </button>
      <Tag node={node} />
      <Badge issues={node.issues} isChecking={isChecking} />
    </div>
  )
}

function Tag({ node }: { node: TreeNode }) {
  if (node.type === 'code') return <span class="tag code">{node.name}</span>
  if (node.type === 'component')
    return (
      <span class="tag comp">
        <span class="angle">&lt;</span>
        {node.name}
        <span class="angle">&gt;</span>
      </span>
    )
  // Files, ids and classes read as attributes inside the tag; visible text follows it, as DevTools shows children.
  const isAttribute = !!node.text && /^[.#]|\.\w{2,5}$/.test(node.text)

  return (
    <span class="tag host">
      <span class="angle">&lt;</span>
      {node.name}
      {isAttribute && <span class="attr"> {node.text}</span>}
      <span class="angle">&gt;</span>
      {!isAttribute && node.text && <span class="text"> {node.text}</span>}
    </span>
  )
}

interface BadgeProps {
  issues: Issue[]
  isChecking: boolean
}

function Badge({ issues, isChecking }: BadgeProps) {
  if (isChecking) return <span class="badge checking">checking…</span>

  const badge = badgeFor(issues)
  if (!badge) return null

  return <span class={`badge ${badge.severity}`}>{badge.text}</span>
}

function worstOf(issues: Issue[]): Issue | undefined {
  return issues.find((issue) => issue.severity === 'poor') ?? issues[0]
}
