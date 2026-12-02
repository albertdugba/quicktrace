/** @jsxImportSource preact */
import { render } from 'preact'
import { SearchCard } from './SearchCard'
import { SettingsCard } from './SettingsCard'

/** Component-based demos: issues here should name the component and its file. */
export function mountComponentDemos(root: HTMLElement) {
  render(
    <>
      <SettingsCard />
      <SearchCard />
    </>,
    root,
  )
}
