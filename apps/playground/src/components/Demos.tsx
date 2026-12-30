/** @jsxImportSource preact */
import { render } from 'preact'
import { SearchCard } from './SearchCard'
import { SettingsCard } from './SettingsCard'

export function mountComponentDemos(root: HTMLElement) {
  render(
    <>
      <SettingsCard />
      <SearchCard />
    </>,
    root,
  )
}
