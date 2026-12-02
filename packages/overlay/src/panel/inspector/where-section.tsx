/** @jsxImportSource preact */
import { type Issue, primaryLocation } from '@quicktrace/core'
import { CodeBlock, Section, SourceLink } from '../parts'
import { whereComponent } from '../tree-model'

export function WhereSection({ issue }: { issue: Issue }) {
  const location = primaryLocation(issue)
  if (!location && !issue.resourceURL && !issue.element) return null
  const component = whereComponent(issue)

  return (
    <Section title="Where">
      {location ? (
        <div class="qt-where">
          {component && <span class="comp">&lt;{component}&gt;</span>}
          <SourceLink loc={location} />
        </div>
      ) : (
        <div class="qt-where mono">{issue.resourceURL ?? issue.element?.selector}</div>
      )}
      {location?.snippet && <CodeBlock loc={location} />}
    </Section>
  )
}
