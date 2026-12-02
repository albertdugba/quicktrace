/** @jsxImportSource preact */
import { docsFor, EXPLAIN, type Issue } from '@quicktrace/core'
import { DocRow } from '../../docs'
import { InlineText } from '../inline-text'
import { Section } from '../parts'

export function HowToFix({ issue }: { issue: Issue }) {
  const explanation = EXPLAIN[issue.kind]
  return (
    <Section title="How to fix">
      <div class="qt-advice">
        <p>{explanation.why}</p>
        <ul>
          {explanation.fixes.map((fix) => (
            <InlineText key={fix} as="li" text={fix} />
          ))}
        </ul>
      </div>
    </Section>
  )
}

export function LearnMore({ issue }: { issue: Issue }) {
  return (
    <Section title="Learn more">
      <div class="qt-docs">
        {docsFor(issue.kind, String(issue.details.type ?? '')).map((doc) => (
          <DocRow key={doc.url} doc={doc} />
        ))}
      </div>
    </Section>
  )
}
