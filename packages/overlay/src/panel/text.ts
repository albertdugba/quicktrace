import { formatValue } from '@quicktrace/core'

/** `layoutReads` → `layoutReads`, `LayoutReads` → `layoutReads`: detail keys shown as code-style keys. */
export const camel = (key: string) => key.replace(/^./, (firstLetter) => firstLetter.toLowerCase())

/** A detail value with the unit its key implies. */
export function formatDetail(key: string, value: string | number | boolean): string {
  if (typeof value !== 'number') return String(value)
  if (/^(bytes|transferSize|decodedSize)$/i.test(key)) return formatValue(value, 'bytes')
  if (/delay|processing|ms$|duration|load|time|ttfb|andLayout$/i.test(key)) return `${value}ms`
  if (/px$/i.test(key)) return `${value}px`

  return String(value)
}

/** Escapes text, then turns `code` and **bold** into HTML. Safe to inject: every `<`, `>` and `&` is escaped first. */
export function inlineCode(text: string): string {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return escaped.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

/** "2× over" past double the budget, "40% over" below it. */
export function overBudgetLabel(value: number, budget: number): string {
  const ratio = value / Math.max(budget, Number.EPSILON)
  if (ratio >= 1.95) return `${Math.round(ratio).toLocaleString('en-US')}× over`
  return `${Math.max(1, Math.round((ratio - 1) * 100))}% over`
}
