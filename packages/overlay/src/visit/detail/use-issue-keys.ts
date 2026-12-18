import { useEffect, useRef } from 'preact/hooks'
import { actionForKey, type IssueAction } from './issue-keys'

/** Runs the open issue's actions from the keyboard. Listens on the window, so it works in the frame and the page. */
export function useIssueKeys(run: (action: IssueAction) => void) {
  // The handler changes every render; the listener stays put and reads the latest.
  const latest = useRef(run)
  latest.current = run

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // In a shadow root the event's target is the host; the first entry of the path is what really has focus.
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
