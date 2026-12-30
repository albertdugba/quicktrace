/** @jsxImportSource preact */
import { formatValue, type Issue, primaryLocation } from '@quicktrace/core'
import { InlineText } from '../../panel/inline-text'
import { whereComponent } from '../../panel/issue-names'
import { CodeBlock, SourceLink } from '../../panel/parts'
import { tipsFor } from './detail-model'

export function CodeExcerpt({ issue }: { issue: Issue }) {
  const location = primaryLocation(issue)
  const component = whereComponent(issue)
  const [advice] = tipsFor(issue)
  return (
    <div class="qt-dcode">
      {location && (
        <div class="qt-where">
          {component && <span class="comp">&lt;{component}&gt;</span>}
          <SourceLink location={location} />
        </div>
      )}
      {location?.snippet && <CodeBlock location={location} note={formatValue(issue.value, issue.unit)} />}
      {advice && <InlineText as="p" class="advice" text={advice} />}
    </div>
  )
}
