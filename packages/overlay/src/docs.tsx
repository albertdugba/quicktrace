/** @jsxImportSource preact */
import type { DocLink, MetricDoc } from '@quicktrace/core'
import { Icon } from './icons'
import { SOURCE_LOGOS } from './logo-images'
import { useTip } from './tooltip'

/** The linked site's own logo, as a small rounded tile. */
export function SourceMark({ source }: { source: DocLink['source'] }) {
  return (
    <span class="qt-srcmark" aria-hidden="true">
      <img src={SOURCE_LOGOS[source]} alt="" width={20} height={20} draggable={false} />
    </span>
  )
}

function prettyURL(url: string): string {
  const parsed = new URL(url)
  return (parsed.host.replace(/^www\./, '') + parsed.pathname).replace(/\/$/, '').replace('/en-US/docs', '')
}

/** Tooltip body for a reference: where it's from, what it is, what you'll get. */
function DocTip({ doc }: { doc: DocLink }) {
  return (
    <>
      <div class="qt-tip-source">
        <SourceMark source={doc.source} />
        {doc.source}
      </div>
      <div class="qt-tip-title">{doc.title}</div>
      <p class="qt-tip-text">{doc.summary}</p>
      <div class="qt-tip-url mono">{prettyURL(doc.url)}</div>
    </>
  )
}

export function DocRow({ doc }: { doc: DocLink }) {
  const tip = useTip(() => <DocTip doc={doc} />)
  return (
    <a class="qt-doc" href={doc.url} target="_blank" rel="noreferrer noopener" {...tip}>
      <SourceMark source={doc.source} />
      <span class="src">{doc.source}</span>
      <span class="title">{doc.title}</span>
      <Icon.external />
    </a>
  )
}

/** Hover card for a metric label: what it measures, thresholds, and where to read more. */
export function MetricTip({ doc }: { doc: MetricDoc }) {
  const levels = ['good', 'needs-improvement', 'poor'] as const
  const names = ['Good', 'Needs work', 'Poor']
  return (
    <>
      <div class="qt-tip-title">
        {doc.name} <span class="muted">· {doc.full}</span>
      </div>
      <p class="qt-tip-text">{doc.description}</p>
      <div class="qt-tip-thresholds num">
        {levels.map((level, index) => (
          <span role="img" aria-label={`${names[index]}: ${doc.thresholds[index]}`}>
            <span class={`dot ${level}`} />
            {doc.thresholds[index]}
          </span>
        ))}
      </div>
      <div class="qt-tip-links">
        {doc.links.map((link) => (
          <a href={link.url} target="_blank" rel="noreferrer noopener">
            <SourceMark source={link.source} />
            <span class="src">{link.source}</span>
            {link.title}
            <Icon.external />
          </a>
        ))}
      </div>
    </>
  )
}
