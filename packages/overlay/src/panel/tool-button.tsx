/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'
import { Icon } from '../icons'
import type { PanelProps } from './types'

interface ToolButtonProps {
  label: string
  tip?: string
  onClick: () => void
  isPressed?: boolean
  isDisabled?: boolean
  text?: string
  children: ComponentChildren
}

export function ToolButton({ label, tip, onClick, isPressed, isDisabled, text, children }: ToolButtonProps) {
  return (
    <button
      type="button"
      class={text ? 'tb-btn labelled' : 'tb-btn'}
      aria-label={label}
      data-tip={tip}
      aria-pressed={isPressed}
      disabled={isDisabled}
      onClick={onClick}
    >
      {children}
      {text && <span class="tb-text">{text}</span>}
    </button>
  )
}

export function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <ToolButton label="Back to the list" onClick={onBack}>
      <Icon.back />
    </ToolButton>
  )
}

type InspectButtonProps = Pick<PanelProps, 'inspecting' | 'onInspect'> & { text?: string }

export function InspectButton(props: InspectButtonProps) {
  return (
    <ToolButton
      label="Select an element on the page to inspect it"
      tip="Select an element  ⌥⇧C"
      text={props.text}
      isPressed={props.inspecting}
      onClick={props.onInspect}
    >
      <Icon.select />
    </ToolButton>
  )
}

export function ClearIssuesButton(props: Pick<PanelProps, 'issues' | 'onSelect' | 'onClear'>) {
  const clear = () => {
    props.onSelect(null)
    props.onClear()
  }

  return (
    <ToolButton label="Clear all issues" tip="Clear all issues" isDisabled={props.issues.length === 0} onClick={clear}>
      <Icon.eraser />
    </ToolButton>
  )
}

export function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <ToolButton label="Close" onClick={onClose}>
      <Icon.close />
    </ToolButton>
  )
}
