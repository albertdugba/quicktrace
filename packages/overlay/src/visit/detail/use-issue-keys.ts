import { useEffect, useRef } from 'preact/hooks'
import { actionForKey, type IssueAction } from './issue-keys'

/** Runs the open issue's actions from the keyboard. */
export function useIssueKeys(run: (action: IssueAction) => void) {
  const latest = useRef(run)
  latest.current = run

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // In a shadow root the event's target is the host; the path has the focused element.
      const target = event.composedPath()[0]
      const action = actionForKey({
        key: event.key,
        altKey: event.altKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        isTyping: isTypingIn(target),
      })
      if (!action) return

      event.preventDefault()
      latest.current(action)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
}

function isTypingIn(target: EventTarget | undefined): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}
