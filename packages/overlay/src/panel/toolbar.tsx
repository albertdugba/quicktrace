/** @jsxImportSource preact */
import { Icon } from './../icons'
import { MoreMenu } from './more-menu'
import { RoutePicker } from './route-picker'
import { ClearIssuesButton, CloseButton, InspectButton } from './tool-button'
import type { PanelProps } from './types'

type ToolbarProps = PanelProps & { route: string; query: string; onQuery: (query: string) => void }

/** The classic panel's top bar: inspect, page scope, filter, clear, menu and close. */
export function Toolbar(props: ToolbarProps) {
  return (
    <header class="qt-toolbar">
      <InspectButton {...props} />
      <span class="tb-sep" />
      <RoutePicker {...props} route={props.route} />
      <span class="tb-sep" />
      <label class="tb-search">
        <Icon.search />
        <input
          type="search"
          placeholder="Filter (text or /regex/)"
          value={props.query}
          onInput={(event) => props.onQuery((event.target as HTMLInputElement).value)}
          spellcheck={false}
        />
      </label>
      <ClearIssuesButton {...props} />
      <MoreMenu {...props} />
      <CloseButton onClose={props.onClose} />
    </header>
  )
}
