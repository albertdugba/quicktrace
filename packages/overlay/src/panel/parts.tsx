/** @jsxImportSource preact */

import { formatValue, type Issue, type SourceLocation } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { openInEditor, shortFile } from '../actions'
import { Icon } from '../icons'

interface SectionProps {
  title: string
  badge?: string
  children: ComponentChildren
}

/** `badge` is a one-character mark drawn in a circle before the title: `?`, `✓`. */
export function Section({ title, badge, children }: SectionProps) {
  return (
    <section class="qt-section">
      <h4>
        {badge && (
          <span class="badge" aria-hidden="true">
            {badge}
          </span>
        )}
        {title}
      </h4>
      {children}
    </section>
  )
}

/** `key: value` rows, coloured like props in React DevTools. */
export function KeyValues({ rows }: { rows: Array<[string, ComponentChildren]> }) {
  return (
    <div class="qt-kv mono">
      {rows.map(([key, value]) => (
        <div>
          <span class="k">{key}</span>
          <span class="colon">:</span>
          <span class="v">{value}</span>
        </div>
      ))}
    </div>
  )
}

interface NodeRowProps {
  name: string
  library?: string
  location?: SourceLocation
  value?: string
  share?: number
  count?: number
  tag?: string
  note?: string
}

/** One row in a list of functions or components, like "rendered by" in React DevTools. */
export function NodeRow(props: NodeRowProps) {
  const component = props.name.startsWith('<')
  return (
    <div class="qt-nrow">
      <span class={`n mono${component ? ' comp' : ''}${props.library ? ' lib' : ''}`}>
        {props.name}
        {props.count !== undefined && props.count > 1 && <span class="key"> ×{props.count.toLocaleString()}</span>}
        {props.tag && <span class="tag">{props.tag}</span>}
      </span>
      {props.value && <span class="nv num">{props.value}</span>}
      <span class="nloc mono">
        {props.note && <span class="note">{props.note}</span>}
        <Location location={props.location} library={props.library} />
      </span>
      {props.share !== undefined && (
        <span class="nbar">
          <span style={{ width: `${Math.max(2, Math.min(100, props.share * 100))}%` }} />
        </span>
      )}
    </div>
  )
}

interface LocationProps {
  location?: SourceLocation
  library?: string
}

function Location({ location, library }: LocationProps) {
  if (location) return <SourceLink location={location} />
  if (library) return <span class="note">{library}</span>
  return null
}

/** Splits "412ms" into ["412", "ms"] so the unit can be set quieter than the number. */
export function split(value: number, unit: Issue['unit']): [string, string] {
  const text = formatValue(value, unit)
  const match = /^([\d.,]+)(.*)$/.exec(text)
  return match ? [match[1]!, match[2]!] : [text, '']
}

export function Value({ issue }: { issue: Pick<Issue, 'value' | 'unit'> }) {
  const [numeric, unit] = split(issue.value, issue.unit)
  return (
    <span class="num">
      {numeric}
      <span class="unit">{unit}</span>
    </span>
  )
}

export function SourceLink({ location }: { location: SourceLocation }) {
  return (
    <button
      type="button"
      class="qt-link mono"
      onClick={() => openInEditor(location)}
      title={`Open ${location.file}:${location.line}`}
    >
      <span>
        {shortFile(location.file)}:{location.line}
      </span>
      <Icon.external />
    </button>
  )
}

export function CodeBlock({ location, note }: { location: SourceLocation; note?: string }) {
  const snippet = location.snippet!
  return (
    <pre class="qt-code mono">
      {snippet.lines.map((text, index) => {
        const lineNumber = snippet.startLine + index
        return (
          <div class={`qt-line${lineNumber === location.line ? ' hit' : ''}`}>
            <span class="ln num">{lineNumber}</span>
            <span class="tx">{text || ' '}</span>
            {note && lineNumber === location.line && <span class="cost">{note}</span>}
          </div>
        )
      })}
    </pre>
  )
}
