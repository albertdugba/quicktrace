/** @jsxImportSource preact */
import type { GroupBy } from './tree-model'

const VIEWS: Array<[GroupBy, string]> = [
  ['fixes', 'Fixes'],
  ['kind', 'Kind'],
  ['component', 'Component'],
]

interface ViewSwitchProps {
  label: string
  view: GroupBy
  onChange: (view: GroupBy) => void
}

export function ViewSwitch({ label, view, onChange }: ViewSwitchProps) {
  return (
    <div class="qt-treehead">
      <span class="num">{label}</span>
      <span class="spacer" />
      <div class="qt-seg" role="radiogroup" aria-label="Show issues as">
        {VIEWS.map(([value, name]) => (
          <button key={value} type="button" role="radio" aria-checked={view === value} onClick={() => onChange(value)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
