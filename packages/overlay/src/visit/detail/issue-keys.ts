export type IssueAction = 'show' | 'open' | 'ask' | 'check' | 'ignore'

/** One letter per action on the open issue, shown in each button's tooltip. */
export const ISSUE_KEYS: Record<IssueAction, string> = {
  show: 'S',
  open: 'O',
  ask: 'A',
  check: 'F',
  ignore: 'I',
}

interface KeyLike {
  key: string
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  isTyping: boolean
}

/** The action a key press asks for, or undefined while typing, with a modifier held, or for any other key. */
export function actionForKey(press: KeyLike): IssueAction | undefined {
  if (press.isTyping || press.altKey || press.ctrlKey || press.metaKey) return undefined
  const letter = press.key.toUpperCase()
  return (Object.keys(ISSUE_KEYS) as IssueAction[]).find((action) => ISSUE_KEYS[action] === letter)
}

/** "Show on page  S", the panel's way of putting a shortcut in a tooltip. */
export function withKey(tip: string, action: IssueAction): string {
  return `${tip}  ${ISSUE_KEYS[action]}`
}
