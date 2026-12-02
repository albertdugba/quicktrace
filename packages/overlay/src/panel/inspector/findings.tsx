/** @jsxImportSource preact */
import type { Finding } from '@quicktrace/core'
import { InlineText } from '../inline-text'
import { Section } from '../parts'

export function Findings({ findings }: { findings: Finding[] }) {
  if (findings.length === 0) return null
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
    </Section>
  )
}
