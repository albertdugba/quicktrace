/** @jsxImportSource preact */
import { type Issue, primaryLocation } from '@quicktrace/core'
import { shortFile } from '../../actions'
import { whereComponent } from '../issue-names'
import { CodeBlock, Section, SourceLink } from '../parts'

interface WhereSectionProps {
  issue: Issue
  title?: (where: string) => string
  badge?: string
}

/** `title` and `badge` let a pane name the section by what it shows, such as `Why · main.ts:40`. */
export function WhereSection({ issue, title, badge }: WhereSectionProps) {
  const location = primaryLocation(issue)
  if (!location && !issue.resourceURL && !issue.element) return null

  const component = whereComponent(issue)

  return (
    <Section
      title={title ? title(location ? `${shortFile(location.file)}:${location.line}` : 'the page') : 'Where'}
      badge={badge}
    >
      {location ? (
        <div class="qt-where">
          {component && <span class="comp">&lt;{component}&gt;</span>}
          <SourceLink location={location} />
        </div>
      ) : (
        <div class="qt-where mono">{issue.resourceURL ?? issue.element?.selector}</div>
      )}
      {location?.snippet && <CodeBlock location={location} />}
    </Section>
  )
}
