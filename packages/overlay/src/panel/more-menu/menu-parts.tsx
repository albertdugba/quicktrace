/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'
import type { Corner } from '../../app'
import { Icon } from '../../icons'
import type { Theme } from '../../theme'

const CORNERS: Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right']

interface CheckItemProps {
  isChecked: boolean
  onToggle: () => void
  children: ComponentChildren
}

export function CheckItem({ isChecked, onToggle, children }: CheckItemProps) {
  return (
    <button type="button" onClick={onToggle} role="menuitemcheckbox" aria-checked={isChecked}>
      <span class="tick">{isChecked && <Icon.check2 />}</span>
      <span class="label">{children}</span>
    </button>
  )
}

export function ActionItem({ onClick, children }: { onClick: () => void; children: ComponentChildren }) {
  return (
    <button type="button" onClick={onClick}>
      <span class="tick" />
      <span class="label">{children}</span>
    </button>
  )
}

/** Four buttons laid out like the screen's corners; the pressed one is where the dock sits. */
export function CornerPicker({ corner, onCorner }: { corner: Corner; onCorner: (corner: Corner) => void }) {
  return (
    <>
      <div class="qt-menu-label">Position</div>
      <div class="qt-corners" role="group" aria-label="Dock position">
        {CORNERS.map((candidate) => (
          <button
            type="button"
            key={candidate}
            class={`corner ${candidate}`}
            aria-pressed={corner === candidate}
            aria-label={candidate.replace('-', ' ')}
            onClick={() => onCorner(candidate)}
          >
            <i />
          </button>
        ))}
      </div>
    </>
  )
}

const THEMES: [Theme, string][] = [
  ['system', 'System'],
  ['light', 'Light'],
  ['dark', 'Dark'],
]

export function ThemePicker({ theme, onTheme }: { theme: Theme; onTheme: (theme: Theme) => void }) {
  return (
    <div class="qt-menu-row">
      <span class="qt-menu-label">Theme</span>
      <div class="qt-seg" role="radiogroup" aria-label="Theme">
        {THEMES.map(([value, name]) => (
          <button key={value} type="button" role="radio" aria-checked={theme === value} onClick={() => onTheme(value)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}

export function MenuShortcuts() {
  return (
    <div class="qt-menu-keys">
      <span>
        Toggle <kbd>⌥⇧Q</kbd>
      </span>
      <span>
        Inspect <kbd>⌥⇧C</kbd>
      </span>
    </div>
  )
}
