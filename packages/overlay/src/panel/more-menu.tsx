/** @jsxImportSource preact */
import { useState } from 'preact/hooks'
import { useFloating } from '../floating'
import { Icon } from '../icons'
import { ActionItem, CheckItem, CornerPicker, MenuShortcuts, ThemePicker } from './more-menu/menu-parts'
import type { PanelProps } from './types'
import { usePopover } from './use-popover'

const MENU_PLACEMENT = { placement: 'bottom-end', gap: 6, fitHeight: true, maxHeight: 420 } as const

/** The panel's settings menu: live flashes, panel style, clearing, theme, dock position and shortcuts. */
export function MoreMenu(props: PanelProps) {
  const { open: isOpen, setOpen, ref } = usePopover()
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null)
  const [menu, setMenu] = useState<HTMLDivElement | null>(null)

  useFloating(isOpen ? trigger : null, menu, MENU_PLACEMENT)

  const isClassic = props.panelStyle === 'classic'
  const clearIssues = () => {
    props.onClear()
    setOpen(false)
  }

  return (
    <div class="qt-anchor" ref={ref}>
      <button
        type="button"
        ref={setTrigger}
        class="btn-icon"
        onClick={() => setOpen(!isOpen)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="More"
      >
        <Icon.more />
      </button>

      {isOpen && (
        <div ref={setMenu} class="qt-menu surface" role="menu">
          <CheckItem isChecked={props.live} onToggle={() => props.onLive(!props.live)}>
            Flash issues on the page
          </CheckItem>
          <CheckItem isChecked={isClassic} onToggle={() => props.onPanelStyle(isClassic ? 'visit' : 'classic')}>
            Use the classic panel
          </CheckItem>
          <ActionItem onClick={clearIssues}>Clear issues</ActionItem>
          <hr />
          <ThemePicker theme={props.theme} onTheme={props.onTheme} />
          <CornerPicker corner={props.corner} onCorner={props.onCorner} />
          <hr />
          <MenuShortcuts />
        </div>
      )}
    </div>
  )
}
