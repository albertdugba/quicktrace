/** @jsxImportSource preact */

import { formatValue, type Issue, type SourceLocation } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { openInEditor, shortFile } from '../actions'
import { Icon } from '../icons'

export function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="qt-section">
      <h4>{title}</h4>
      {children}
    </section>
  )
}

/** `key: value` rows, coloured like props in React DevTools. */
export function KeyValues({ rows }: { rows: Array<[string, ComponentChildren]> }) {
  return (
    <div class="qt-kv mono">
      {rows.map(([k, v]) => (
        <div>
          <span class="k">{k}</span>
          <span class="colon">:</span>
          <span class="v">{v}</span>
        </div>
      ))}
    </div>
  )
}

/** One row in a list of functions or components, like "rendered by" in React DevTools. */
export function NodeRow(p: {
  name: string
  lib?: string
  loc?: SourceLocation
  value?: string
  share?: number
  count?: number
  tag?: string
  note?: string
}) {
  const comp = p.name.startsWith('<')
  return (
    <div class="qt-nrow">
      <span class={`n mono${comp ? ' comp' : ''}${p.lib ? ' lib' : ''}`}>
        {p.name}
        {p.count !== undefined && p.count > 1 && <span class="key"> ×{p.count.toLocaleString()}</span>}
        {p.tag && <span class="tag">{p.tag}</span>}
      </span>
      {p.value && <span class="nv num">{p.value}</span>}
      <span class="nloc mono">
        {p.note && <span class="note">{p.note}</span>}
        {p.loc ? <SourceLink loc={p.loc} /> : p.lib ? <span class="note">{p.lib}</span> : null}
      </span>
      {p.share !== undefined && (
        <span class="nbar">
          <span style={{ width: `${Math.max(2, Math.min(100, p.share * 100))}%` }} />
        </span>
      )}
    </div>
  )
}

/** Splits "412ms" into ["412", "ms"] so the unit can be set quieter than the number. */
export function split(value: number, unit: Issue['unit']): [string, string] {
  const text = formatValue(value, unit)
  const m = /^([\d.,]+)(.*)$/.exec(text)
  return m ? [m[1]!, m[2]!] : [text, '']
}

export function Value({ issue }: { issue: Pick<Issue, 'value' | 'unit'> }) {
  const [num, unit] = split(issue.value, issue.unit)
  return (
    <span class="num">
      {num}
      <span class="unit">{unit}</span>
    </span>
  )
}

export function SourceLink({ loc }: { loc: SourceLocation }) {
  return (
    <button type="button" class="qt-link mono" onClick={() => openInEditor(loc)} title={`Open ${loc.file}:${loc.line}`}>
      <span>
        {shortFile(loc.file)}:{loc.line}
      </span>
      <Icon.external />
    </button>
  )
}

export function CodeBlock({ loc }: { loc: SourceLocation }) {
  const snippet = loc.snippet!
  return (
    <pre class="qt-code mono">
      {snippet.lines.map((text, i) => {
        const n = snippet.startLine + i
        return (
          <div class={`qt-line${n === loc.line ? ' hit' : ''}`}>
            <span class="ln num">{n}</span>
            <span class="tx">{text || ' '}</span>
          </div>
        )
      })}
    </pre>
  )
}
