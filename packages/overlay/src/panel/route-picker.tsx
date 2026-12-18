/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { useFloating } from '../floating'
import { Icon } from '../icons'
import type { PanelProps, Scope } from './types'
import { usePopover } from './use-popover'

const MENU_PLACEMENT = { placement: 'bottom-start', gap: 6, fitHeight: true, maxHeight: 360 } as const

/** Poor and needs-improvement counts as coloured dots, or a dash when there are none. */
function SeverityDots({ issues }: { issues: Issue[] }) {
  const poor = issues.filter((issue) => issue.severity === 'poor').length
  const needsImprovement = issues.length - poor

  return (
    <span class="counts num">
      {poor > 0 && (
        <span>
          <span class="dot poor" />
          {poor}
        </span>
      )}
      {needsImprovement > 0 && (
        <span>
          <span class="dot needs-improvement" />
          {needsImprovement}
        </span>
      )}
      {issues.length === 0 && <span class="muted">—</span>}
    </span>
  )
}

interface ScopeOptionProps {
  isChecked: boolean
  onPick: () => void
  label: ComponentChildren
  issues: Issue[]
  note?: string
}

function ScopeOption({ isChecked, onPick, label, issues, note }: ScopeOptionProps) {
  return (
    <button type="button" role="menuitemradio" aria-checked={isChecked} onClick={onPick}>
      <span class="tick">{isChecked && <Icon.check2 />}</span>
      <span class="label">{label}</span>
      {note && <span class="note">{note}</span>}
      <SeverityDots issues={issues} />
    </button>
  )
}

/** Picks which pages the list shows: the current one, all of them, or one visited page. */
export function RoutePicker(props: PanelProps & { route: string }) {
  const { open: isOpen, setOpen, ref } = usePopover()
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null)
  const [menu, setMenu] = useState<HTMLDivElement | null>(null)

  useFloating(isOpen ? trigger : null, menu, MENU_PLACEMENT)

  const issuesOn = (route: string) => props.issues.filter((issue) => issue.page === route)
  const optionFor = (scope: Scope) => ({
    isChecked: props.scope === scope,
    onPick: () => {
      props.onScope(scope)
      setOpen(false)
    },
  })

  return (
    <div class="qt-anchor" ref={ref}>
      <button
        type="button"
        ref={setTrigger}
        class="qt-routebtn"
        onClick={() => setOpen(!isOpen)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <span class="path mono">{props.route === 'all' ? 'All pages' : props.route}</span>
        <Icon.chevronDown />
      </button>

      {isOpen && (
        <div ref={setMenu} class="qt-menu surface" role="menu">
          <ScopeOption {...optionFor('current')} label="Current page" issues={issuesOn(props.currentRoute)} />
          <ScopeOption {...optionFor('all')} label="All pages" issues={props.issues} />
          {props.routes.length > 0 && <div class="qt-menu-label">Pages visited</div>}
          {props.routes.map((route) => (
            <ScopeOption
              key={route.route}
              {...optionFor(route.route)}
              label={<span class="mono">{route.route}</span>}
              issues={issuesOn(route.route)}
              note={route.route === props.currentRoute ? 'here' : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}
