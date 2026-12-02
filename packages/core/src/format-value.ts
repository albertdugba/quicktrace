import type { Unit } from '@quicktrace/protocol'

export function formatValue(value: number, unit: Unit): string {
  switch (unit) {
    case 'ms':
      // Past a second, seconds read better: 23.8s, not 23764ms.
      return value >= 1000 ? `${(value / 1000).toFixed(value >= 10_000 ? 1 : 2)}s` : `${Math.round(value)}ms`
    case 'bytes':
      return value >= 1_000_000 ? `${(value / 1_000_000).toFixed(1)}MB` : `${Math.round(value / 1000)}KB`
    case 'ratio':
      return `${value}×`
    case 'score':
      return value.toFixed(3)
  }
}
