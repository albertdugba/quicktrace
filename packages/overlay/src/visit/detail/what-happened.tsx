/** @jsxImportSource preact */
import { EXPLAIN, type Issue } from '@quicktrace/core'
import { InlineText } from '../../panel/inline-text'
import { Section } from '../../panel/parts'
import { Story } from '../../stories/story'

export function WhatHappened({ issue }: { issue: Issue }) {
  return (
    <Section title="What happened">
      <Story issue={issue} isBare />
      <div class="qt-dbrowser">
        <span class="label">In the browser</span>
        <InlineText as="p" text={EXPLAIN[issue.kind].browser} />
      </div>
    </Section>
  )
}
