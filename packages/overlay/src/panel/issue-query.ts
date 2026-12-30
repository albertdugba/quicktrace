import { EXPLAIN, type Issue, primaryLocation } from '@quicktrace/core'
import { matcher } from './matcher'

export type Qualifier = 'kind' | 'file' | 'component' | 'page' | 'is'

export interface IssueQuery {
  qualifiers: { name: Qualifier; value: string }[]
  text: string
}

const QUALIFIERS: Record<string, Qualifier> = {
  kind: 'kind',
  file: 'file',
  component: 'component',
  comp: 'component',
  page: 'page',
  is: 'is',
}

const SEVERITY_WORDS: Record<string, Issue['severity']> = {
  poor: 'poor',
  bad: 'poor',
  warn: 'needs-improvement',
  'needs-improvement': 'needs-improvement',
}

/** Splits "kind:reflow file:Card resize" into its qualifiers and "resize". */
export function parseQuery(query: string): IssueQuery {
  const qualifiers: IssueQuery['qualifiers'] = []
  const words: string[] = []
  for (const word of query.trim().split(/\s+/).filter(Boolean)) {
    const [, name, value] = /^([a-z]+):(.+)$/i.exec(word) ?? []
    const qualifier = name ? QUALIFIERS[name.toLowerCase()] : undefined
    if (qualifier && value) qualifiers.push({ name: qualifier, value: value.toLowerCase() })
    else words.push(word)
  }
  return { qualifiers, text: words.join(' ') }
}

/** Whether an issue passes every qualifier and its free text. */
export function matchesQuery(issue: Issue, query: IssueQuery, searchText: string): boolean {
  return query.qualifiers.every((qualifier) => matchesQualifier(issue, qualifier)) && matcher(query.text)(searchText)
}

function matchesQualifier(issue: Issue, { name, value }: IssueQuery['qualifiers'][number]): boolean {
  const has = (text: string | undefined) => !!text && text.toLowerCase().includes(value)

  if (name === 'kind') return has(issue.kind) || has(EXPLAIN[issue.kind].label)
  if (name === 'file') return has(primaryLocation(issue)?.file) || has(issue.resourceURL)
  if (name === 'component')
    return has(issue.component) || has(issue.element?.component) || has(issue.callSite?.functionName)
  if (name === 'page') return has(issue.page)
  return SEVERITY_WORDS[value] === issue.severity
}
