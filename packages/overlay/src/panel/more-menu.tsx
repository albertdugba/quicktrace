/** @jsxImportSource preact */

import { useState } from 'preact/hooks'
import type { Corner } from './../app'
import { useFloating } from './../floating'
import { Icon } from './../icons'
import type { PanelProps } from './types'
import { usePopover } from './use-popover'

const CORNERS: Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right']

export function MoreMenu(props: PanelProps) {
  const { open, setOpen, ref } = usePopover()
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null)
  const [menu, setMenu] = useState<HTMLDivElement | null>(null)
  useFloating(open ? btn : null, menu, { placement: 'bottom-end', gap: 6, fitHeight: true, maxHeight: 420 })
  return (
    <div class="qt-anchor" ref={ref}>
      <button
        type="button"
        ref={setBtn}
        class="btn-icon"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More"
      >
        <Icon.more />
      </button>
      {open && (
        <div ref={setMenu} class="qt-menu surface" role="menu">
          <button
            type="button"
            onClick={() => props.onLive(!props.live)}
            role="menuitemcheckbox"
            aria-checked={props.live}
          >
            <span class="tick">{props.live && <Icon.check2 />}</span>
            <span class="label">Flash issues on the page</span>
          </button>
          <button
            type="button"
            onClick={() => {
              props.onClear()
              setOpen(false)
            }}
          >
            <span class="tick" />
            <span class="label">Clear issues</span>
          </button>
          <hr />
          <div class="qt-menu-label">Position</div>
          <div class="qt-corners" role="group" aria-label="Dock position">
            {CORNERS.map((c) => (
              <button
                type="button"
                key={c}
                class={`corner ${c}`}
                aria-pressed={props.corner === c}
                aria-label={c.replace('-', ' ')}
                onClick={() => props.onCorner(c)}
              >
                <i />
              </button>
            ))}
          </div>
          <hr />
          <div class="qt-menu-keys">
            <span>
              Toggle <kbd>⌥⇧Q</kbd>
            </span>
            <span>
              Inspect <kbd>⌥⇧C</kbd>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
