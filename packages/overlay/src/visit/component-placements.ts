import { COMPONENT_ATTR, type Issue, type IssueStore } from '@quicktrace/core'
import { ownerOf, treeName } from '../panel/issue-names'
import type { Placement } from './component-tree'
import { resourcePath } from './moment'

// Pages with thousands of annotated elements would make the tab slow to open; the first ones cover the visible app.
const MAX_SCANNED = 5000

/** Where each issue sits in the page, plus every component instance with nothing wrong, read from the DOM. */
export function placementsFor(issues: Issue[], store: Pick<IssueStore, 'elementsFor'>, doc: Document): Placement[] {
  return [...issues.map((issue) => placeIssue(issue, store, doc)), ...quietComponents(doc)]
}

function placeIssue(issue: Issue, store: Pick<IssueStore, 'elementsFor'>, doc: Document): Placement {
  const element = store.elementsFor(issue.id)[0] ?? findElement(issue, doc)

  if (element) {
    const path = ownersOf(element)
    const isComponentRoot =
      element.getAttribute(COMPONENT_ATTR) !==
      element.parentElement?.closest(`[${COMPONENT_ATTR}]`)?.getAttribute(COMPONENT_ATTR)
    if (isComponentRoot && path.length) return { issue, path }
    return { issue, path, element: describe(element, issue) }
  }
  const owner = ownerOf(issue)
  if (owner) return { issue, path: pathToComponent(owner, doc) }
  if (issue.resourceURL) return { issue, path: [], element: describeResource(issue.resourceURL) }

  return { issue, path: [], code: treeName(issue) }
}

/** The components that own an element, outermost first: `data-qt-comp` marks every element a component rendered. */
function ownersOf(element: Element): string[] {
  const owners: string[] = []
  for (let node: Element | null = element; node; node = node.parentElement) {
    const owner = node.getAttribute(COMPONENT_ATTR)
    if (owner && owners[owners.length - 1] !== owner) owners.push(owner)
  }
  return owners.reverse()
}

function quietComponents(doc: Document): Placement[] {
  const roots = [...doc.querySelectorAll(`[${COMPONENT_ATTR}]`)]
    .slice(0, MAX_SCANNED)
    .filter(
      (element) =>
        element.getAttribute(COMPONENT_ATTR) !==
        element.parentElement?.closest(`[${COMPONENT_ATTR}]`)?.getAttribute(COMPONENT_ATTR),
    )
  return roots.map((element) => ({ path: ownersOf(element) }))
}

function pathToComponent(name: string, doc: Document): string[] {
  const element = doc.querySelector(`[${COMPONENT_ATTR}="${CSS.escape(name)}"]`)
  return element ? ownersOf(element) : [name]
}

function findElement(issue: Issue, doc: Document): Element | null {
  if (issue.element) {
    try {
      const element = doc.querySelector(issue.element.selector)
      if (element) return element
    } catch {
      // A stored selector can be invalid for querySelector (escaped ids); the issue then sits at the root.
    }
  }
  if (!issue.resourceURL) return null

  const path = resourcePath(issue.resourceURL)

  return (
    [...doc.querySelectorAll('link[href], img[src], script[src]')].find(
      (element) => resourcePath(element.getAttribute('href') ?? element.getAttribute('src') ?? '') === path,
    ) ?? null
  )
}

function describe(element: Element, issue: Issue): NonNullable<Placement['element']> {
  const tag = element.tagName.toLowerCase()
  const url = element.getAttribute('href') ?? element.getAttribute('src')
  if (url && (tag === 'link' || tag === 'img' || tag === 'script')) return { tag, text: fileName(url) }

  const quoted = /"(.+)"/.exec(issue.element?.label ?? '')?.[1]
  if (quoted) return { tag, text: quoted }
  if (element.id) return { tag, text: `#${element.id}` }

  const cls = [...element.classList].find((name) => !name.startsWith('qt-'))

  return { tag, text: cls && `.${cls}` }
}

function describeResource(url: string): NonNullable<Placement['element']> {
  const name = fileName(url)
  if (/\.css$/i.test(name)) return { tag: 'link', text: name }
  if (/\.[mc]?[jt]sx?$/i.test(name)) return { tag: 'script', text: name }

  return { tag: 'img', text: name }
}

const fileName = (url: string) => resourcePath(url).split('/').filter(Boolean).pop() ?? url
