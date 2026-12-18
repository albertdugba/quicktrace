import { describe, expect, it, vi } from 'vitest'
import type { PanelProps } from '../panel/types'
import { anIssue } from '../test-factories'
import { applyPanelAction } from './page-state'

function panelWith(overrides: Partial<PanelProps> = {}): PanelProps {
  return {
    issues: [anIssue({ id: 'a' }), anIssue({ id: 'b' })],
    onSelect: vi.fn(),
    onHover: vi.fn(),
    onIgnore: vi.fn(),
    onClose: vi.fn(),
    onCorner: vi.fn(),
    ...overrides,
  } as unknown as PanelProps
}

describe('applyPanelAction', () => {
  it('selects the issue the frame names', () => {
    const panel = panelWith()
    applyPanelAction({ type: 'select', id: 'b' }, panel)
    expect(panel.onSelect).toHaveBeenCalledWith(panel.issues[1])
  })

  it('clears the selection when the frame selects nothing', () => {
    const panel = panelWith()
    applyPanelAction({ type: 'select', id: null }, panel)
    expect(panel.onSelect).toHaveBeenCalledWith(null)
  })

  it('drops an action on an issue the page no longer has', () => {
    const panel = panelWith()
    applyPanelAction({ type: 'ignore', id: 'gone' }, panel)
    expect(panel.onIgnore).not.toHaveBeenCalled()
  })

  it('passes settings through to the page', () => {
    const panel = panelWith()
    applyPanelAction({ type: 'corner', corner: 'top-right' }, panel)
    expect(panel.onCorner).toHaveBeenCalledWith('top-right')
  })
})
