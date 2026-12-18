/** @jsxImportSource preact */
import { diagnose, type Issue, primaryLocation } from '@quicktrace/core'
import { InlineText } from '../../panel/inline-text'
import { whereComponent } from '../../panel/issue-names'
import { CodeBlock, Section, SourceLink } from '../../panel/parts'

/** The diagnosis for this issue, then the code it points at: one place for "what" and "where". */
export function WhatWeFound({ issue }: { issue: Issue }) {
  const findings = diagnose(issue)
  const location = primaryLocation(issue)
  if (findings.length === 0 && !location) return null

  const component = whereComponent(issue)
  return (
    <Section title="What we found">
      <ul class="qt-findings">
        {findings.map((finding) =>
          typeof finding === 'string' ? (
            <InlineText key={finding} as="li" text={finding} />
          ) : (
            <li key={finding.text}>
              <InlineText text={finding.text} />
              <ul class="qt-finding-items">
                {finding.items.map((item) => (
                  <InlineText key={item} as="li" text={item} />
                ))}
              </ul>
            </li>
          ),
        )}
      </ul>
      {location && (
        <div class="qt-dcode">
          <div class="qt-where">
            {component && <span class="comp">&lt;{component}&gt;</span>}
            <SourceLink location={location} />
          </div>
          {location.snippet && <CodeBlock location={location} />}
        </div>
      )}
    </Section>
  )
}
