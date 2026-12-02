/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { useFloating } from './../floating'
import { Icon } from './../icons'
import type { PanelProps, Scope } from './types'
import { usePopover } from './use-popover'

export function RoutePicker(props: PanelProps & { route: string }) {
  const { open, setOpen, ref } = usePopover()
  const count = (r: string) => props.issues.filter((i) => i.page === r)
  const pick = (scope: Scope) => {
    props.onScope(scope)
    setOpen(false)
  }
  const item = (scope: Scope, label: ComponentChildren, list: Issue[], note?: string) => {
    const poor = list.filter((i) => i.severity === 'poor').length
    return (
      <button type="button" role="menuitemradio" aria-checked={props.scope === scope} onClick={() => pick(scope)}>
        <span class="tick">{props.scope === scope && <Icon.check2 />}</span>
        <span class="label">{label}</span>
        {note && <span class="note">{note}</span>}
        <span class="counts num">
          {poor > 0 && (
            <span>
              <span class="dot poor" />
              {poor}
            </span>
          )}
          {list.length - poor > 0 && (
            <span>
              <span class="dot needs-improvement" />
              {list.length - poor}
            </span>
          )}
          {list.length === 0 && <span class="muted">—</span>}
        </span>
      </button>
    )
  }
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null)
  const [menu, setMenu] = useState<HTMLDivElement | null>(null)
  useFloating(open ? btn : null, menu, { placement: 'bottom-start', gap: 6, fitHeight: true, maxHeight: 360 })
  return (
    <div class="qt-anchor" ref={ref}>
      <button
        type="button"
        ref={setBtn}
        class="qt-routebtn"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span class="path mono">{props.route === 'all' ? 'All pages' : props.route}</span>
        <Icon.chevronDown />
      </button>
      {open && (
        <div ref={setMenu} class="qt-menu surface" role="menu">
          {item('current', 'Current page', count(props.currentRoute))}
          {item('all', 'All pages', props.issues)}
          {props.routes.length > 0 && <div class="qt-menu-label">Pages visited</div>}
          {props.routes.map((r) =>
            item(
              r.route,
              <span class="mono">{r.route}</span>,
              count(r.route),
              r.route === props.currentRoute ? 'here' : undefined,
            ),
          )}
        </div>
      )}
    </div>
  )
}
