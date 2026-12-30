import type { Capabilities, Issue } from '@quicktrace/protocol'
import {
  codeSection,
  conditionsSection,
  findingsSection,
  guidanceSection,
  measurementsSection,
  relatedElementsSection,
  summarySection,
  taskSection,
  whereLines,
} from './format/ai-sections'
import { profileSection, rendersSection, scriptsSection, stackSection } from './format/tables'

export { formatSource } from './format/tables'
export { formatValue } from './format-value'
export { primaryLocation } from './primary-location'

/** Markdown description of an issue, written for a coding agent. */
export function formatIssueForAI(issue: Issue, conditions?: Capabilities): string {
  const sections = [
    summarySection(issue),
    findingsSection(issue),
    whereLines(issue),
    codeSection(issue),
    stackSection(issue),
    profileSection(issue),
    rendersSection(issue),
    measurementsSection(issue),
    scriptsSection(issue),
    relatedElementsSection(issue),
    conditionsSection(conditions),
    guidanceSection(issue),
    taskSection(issue),
  ]
  return sections.flat().join('\n')
}
