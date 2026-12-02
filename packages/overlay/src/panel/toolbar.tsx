/** @jsxImportSource preact */
import { Icon } from './../icons'
import { MoreMenu } from './more-menu'
import { RoutePicker } from './route-picker'
import type { PanelProps } from './types'

export function Toolbar(props: PanelProps & { route: string; query: string; onQuery: (q: string) => void }) {
  return (
    <header class="qt-toolbar">
      <button
        type="button"
        class="tb-btn"
        aria-pressed={props.inspecting}
        aria-label="Select an element on the page to inspect it"
        data-tip="Select an element  ⌥⇧C"
        onClick={props.onInspect}
      >
        <Icon.select />
      </button>
      <span class="tb-sep" />
      <RoutePicker {...props} route={props.route} />
      <span class="tb-sep" />
      <label class="tb-search">
        <Icon.search />
        <input
          type="search"
          placeholder="Filter (text or /regex/)"
          value={props.query}
          onInput={(e) => props.onQuery((e.target as HTMLInputElement).value)}
          spellcheck={false}
        />
      </label>
      <button
        type="button"
        class="tb-btn"
        data-tip="Clear all issues"
        aria-label="Clear all issues"
        disabled={props.issues.length === 0}
        onClick={() => {
          props.onSelect(null)
          props.onClear()
        }}
      >
        <Icon.eraser />
      </button>
      <MoreMenu {...props} />
      <button type="button" class="tb-btn" onClick={props.onClose} aria-label="Close">
        <Icon.close />
      </button>
    </header>
  )
}

/* ───────────────────────── Tree ───────────────────────── */
